"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { SwitchTrack } from "@/components/settings/switch-track";
import { Button } from "@/components/ui/button";
import { appConfig } from "@/config/app.config";
import { removePushDevice, sendTestPush, subscribePush, unsubscribePush } from "@/features/notifications/actions";
import type { BellData } from "@/features/notifications/bell";
import { base64UrlToBytes, deviceState, isAppleMobile, type DeviceState } from "@/features/notifications/push/device-state";
import { deviceLabelFrom } from "@/features/notifications/push/subscription";
import type { PushDevice, PushSetup } from "@/features/notifications/queries";
import { dayMonth, todayIn } from "@/lib/dates";
import { isInstalledApp } from "@/lib/installed-app";

/**
 * The foot of the bell's card (C461; Notifications N.3, C140): this device's switch, and folded under it the person's
 * devices and what they are told about. The browser decides the state (device-state.ts); permission is only ever
 * asked from a tap.
 */

const name = appConfig.name;

type Message = { tone: "ok" | "error"; text: string };

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

type Detected = { state: DeviceState; thisHash: string | null };

const UNSUPPORTED: Detected = { state: "unsupported", thisHash: null };

/** True when the subscription was made with this VAPID public key (a new key pair needs a new subscription). */
function sameKey(sub: PushSubscription, publicKey: string): boolean {
  const key = sub.options?.applicationServerKey;
  if (!key) return false;
  const a = new Uint8Array(key);
  const b = base64UrlToBytes(publicKey);
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

async function detect(setup: PushSetup): Promise<Detected> {
  const apple = isAppleMobile(navigator.userAgent, navigator.maxTouchPoints);
  const standalone = isInstalledApp();
  const hasServiceWorker = "serviceWorker" in navigator;
  const hasPushManager = "PushManager" in window;
  const hasNotification = "Notification" in window;
  let thisHash: string | null = null;
  if (setup.configured && hasServiceWorker && hasPushManager) {
    const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
    const sub = await reg.pushManager.getSubscription();
    if (sub) thisHash = await sha256Hex(sub.endpoint);
  }
  const state = deviceState({
    configured: setup.configured,
    isAppleMobile: apple,
    standalone,
    hasServiceWorker,
    hasPushManager,
    hasNotification,
    permission: hasNotification ? Notification.permission : "default",
    subscribedHere: thisHash !== null && setup.devices.some((d) => d.endpointHash === thisHash && !d.gone),
  });
  return { state, thisHash };
}

/** What this device is called in "Notify this …". The card is only ever drawn in a browser. */
function deviceWord(): string {
  const label = deviceLabelFrom(navigator.userAgent, navigator.maxTouchPoints);
  if (label === "Mac" || label === "Windows") return "computer";
  return label === "Android" ? "phone" : label === "Browser" ? "browser" : label;
}

/** What to do about a state that a switch cannot change. */
function why(state: DeviceState, device: string): string | null {
  if (state === "install-first") return `To be notified here, tap Share, then Add to Home Screen, and open ${name} from there.`;
  if (state === "blocked") return `Blocked for now. Allow notifications for ${name} in this ${device}’s settings.`;
  if (state === "unsupported") return "This browser cannot receive notifications.";
  if (state === "not-set-up") return "Not set up on the server yet.";
  return null;
}

const shortDay = (d: Date) => dayMonth(todayIn(appConfig.timeZone, d));

function Device({ device: d, here, busy, onRemove }: { device: PushDevice; here: boolean; busy: boolean; onRemove: () => void }) {
  return (
    <li className="flex min-h-12 items-center gap-3 border-t border-foreground/10">
      <span className="min-w-0 flex-1">
        <span className="block text-[0.8125rem]">
          {d.label}
          {here ? <span className="text-muted-foreground">, this one</span> : null}
        </span>
        <span className="block font-mono text-[0.6875rem] text-muted-foreground">
          {d.gone ? "Stopped accepting pushes" : d.lastOkAt ? `Last reached ${shortDay(d.lastOkAt)}` : `Added ${shortDay(d.createdAt)}`}
        </span>
      </span>
      <Button variant="outline" disabled={busy} onClick={onRemove} aria-label={`Remove ${d.label}`} className="hit-44">
        Remove
      </Button>
    </li>
  );
}

const heading = "pt-3 pb-1 text-xs text-muted-foreground";

export function ThisDevice({ own, owner, more, onMore, close }: { own: NonNullable<BellData["own"]>; owner: boolean; more: boolean; onMore: (open: boolean) => void; close: () => void }) {
  const { setup, topics, heldBack, paused } = own;
  const [detected, setDetected] = useState<Detected | null>(null);
  const [message, setMessage] = useState<Message | null>(null);
  const [busy, startTransition] = useTransition();

  useEffect(() => {
    let live = true;
    detect(setup)
      .then((d) => live && setDetected(d))
      .catch(() => live && setDetected(UNSUPPORTED));
    return () => {
      live = false;
    };
  }, [setup]);

  const run = (work: () => Promise<Message | null>) =>
    startTransition(async () => {
      try {
        setMessage(await work());
      } catch {
        setMessage({ tone: "error", text: "Something went wrong. Please try again." });
      }
      setDetected(await detect(setup).catch(() => UNSUPPORTED));
    });

  const turnOn = () =>
    run(async () => {
      if (!setup.publicKey) return { tone: "error", text: "Push is not set up on the server yet." };
      // Asked only here, from the tap (iOS refuses a request that does not come from one).
      const permission = await Notification.requestPermission();
      if (permission !== "granted") return permission === "denied" ? null : { tone: "error", text: "Pushes stay off until you allow them." };
      const reg = await navigator.serviceWorker.ready;
      // Drop the browser's subscription and make a new one when it was made with another key pair (it
      // cannot receive our pushes), or when it is not live in the list (not saved, or marked gone): saving
      // it again could store an endpoint the push service already refuses.
      const existing = await reg.pushManager.getSubscription();
      if (existing) {
        const hash = await sha256Hex(existing.endpoint);
        const live = setup.devices.some((d) => d.endpointHash === hash && !d.gone);
        if (!sameKey(existing, setup.publicKey) || !live) await existing.unsubscribe();
      }
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: base64UrlToBytes(setup.publicKey) });
      const res = await subscribePush(sub.toJSON(), deviceLabelFrom(navigator.userAgent, navigator.maxTouchPoints));
      if (!res.ok) {
        await sub.unsubscribe().catch(() => {});
        return { tone: "error", text: res.error ?? "Could not turn pushes on." };
      }
      return { tone: "ok", text: "On. Send a test to check." };
    });

  const turnOff = () =>
    run(async () => {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        const res = await unsubscribePush(sub.endpoint);
        await sub.unsubscribe().catch(() => {});
        if (!res.ok) return { tone: "error", text: res.error ?? "Could not turn pushes off." };
      }
      return null;
    });

  const test = () =>
    run(async () => {
      // To this device only: the server matches the hash of its endpoint against the caller's own devices.
      const res = await sendTestPush(detected?.thisHash ?? null);
      return res.ok ? { tone: "ok", text: "Sent. It should arrive in a few seconds." } : { tone: "error", text: res.error ?? "Could not send the test." };
    });

  const remove = (id: string) =>
    run(async () => {
      const res = await removePushDevice(id);
      return res.ok ? null : { tone: "error", text: res.error ?? "Could not remove it." };
    });

  const device = deviceWord();
  const state = detected?.state;
  const on = state === "on";
  const reason = state ? why(state, device) : null;
  const waiting = paused
    ? "Paused by the owner: nothing is sent to you for now."
    : setup.configured && !setup.switchedOn
      ? owner
        ? "The hub is not sending yet. Turn it on in Settings."
        : "The hub is not sending yet. It starts when the owner turns it on."
      : null;

  return (
    <div className="flex min-h-0 shrink-0 flex-col border-t border-foreground/10 px-3 pb-1.5">
      <div className="flex min-h-14 items-center gap-3 px-2">
        <span className="min-w-0 flex-1 py-2 text-[0.8125rem]">
          Notify this {device}
          {reason ? <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">{reason}</span> : null}
        </span>
        {reason ? null : (
          <button
            type="button"
            role="switch"
            aria-checked={on}
            aria-label={`Notify this ${device}`}
            disabled={busy || !detected}
            // Permission is only ever asked from this tap; the switch moves once the browser and server agree.
            onClick={on ? turnOff : turnOn}
            className="hit-44 shrink-0 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50"
          >
            <SwitchTrack on={on} />
          </button>
        )}
      </div>
      {message ? (
        <p role={message.tone === "error" ? "alert" : "status"} className={`px-2 pb-2 text-xs ${message.tone === "error" ? "text-status-overdue" : "text-status-ok"}`}>
          {message.text}
        </p>
      ) : null}
      {waiting ? <p className="px-2 pb-2 text-xs text-status-soon">{waiting}</p> : null}
      <button
        type="button"
        aria-expanded={more}
        aria-controls="bell-more"
        onClick={() => onMore(!more)}
        className="flex min-h-11 items-center justify-between gap-3 rounded-xl px-2 text-left text-xs text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
      >
        Your devices and what you hear about
        <ChevronDown aria-hidden className={`size-4 shrink-0 transition-transform motion-reduce:transition-none ${more ? "rotate-180" : ""}`} />
      </button>
      <div id="bell-more" inert={!more} className={`grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none ${more ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
        <div className="max-h-[38svh] overflow-y-auto overscroll-contain px-2">
          {on ? (
            <div className="flex min-h-12 items-center gap-3 border-t border-foreground/10">
              <span className="min-w-0 flex-1 text-[0.8125rem]">See that it works</span>
              <Button variant="outline" disabled={busy} onClick={test} className="hit-44">
                Send a test
              </Button>
            </div>
          ) : null}
          {setup.devices.length > 0 ? (
            <ul aria-label="Your devices">
              {setup.devices.map((d) => (
                <Device key={d.id} device={d} here={d.endpointHash === detected?.thisHash} busy={busy} onRemove={() => remove(d.id)} />
              ))}
            </ul>
          ) : null}
          <p className={`${heading} border-t border-foreground/10`}>You hear about</p>
          {topics.length > 0 ? (
            <ul className="flex flex-col gap-1 pb-2 text-[0.8125rem]">
              {topics.map((words) => (
                <li key={words}>{words}</li>
              ))}
            </ul>
          ) : (
            <p className="pb-2 text-[0.8125rem]">Nothing yet. Once the owner gives you a section, what comes due in it reaches you here.</p>
          )}
          {heldBack.length > 0 ? <p className="pb-2 text-xs text-status-soon">Due dates for {heldBack.join(", ")} stay quiet until you also have Reminders. Ask the owner.</p> : null}
          {owner ? (
            <Link href="/settings/notifications" onClick={close} className="flex min-h-11 items-center justify-between border-t border-foreground/10 text-[0.8125rem] outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
              What the hub sends to everyone
              <span aria-hidden className="text-quiet">
                ›
              </span>
            </Link>
          ) : null}
        </div>
      </div>
    </div>
  );
}
