"use client";

import { useOptimistic, useState, useTransition } from "react";
import { SwitchTrack } from "@/components/settings/switch-track";
import { setPushLive } from "@/features/notifications/actions";

/** The iPhone channel's switch: off, the morning run only logs what it would push; on, it pushes for real. */
export function PushLiveSwitch({ on, configured }: { on: boolean; configured: boolean }) {
  // Shows the new position at once; the saved value comes back from the server (the action refreshes),
  // and on a failure the switch falls back to it by itself.
  const [checked, setOptimistic] = useOptimistic(on);
  const [error, setError] = useState<string | null>(null);
  const [busy, startTransition] = useTransition();

  const toggle = () =>
    startTransition(async () => {
      const next = !checked;
      setOptimistic(next);
      const res = await setPushLive(next);
      setError(res.ok ? null : (res.error ?? "Could not save."));
    });

  return (
    <span className="flex shrink-0 flex-col items-end gap-1">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label="Send iPhone pushes"
        // Without the keys it can still be turned OFF (a switch left on from before), never on.
        disabled={busy || (!configured && !checked)}
        onClick={toggle}
        className="hit-44 shrink-0 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50"
      >
        <SwitchTrack on={checked} />
      </button>
      {error ? (
        <span role="alert" className="max-w-48 text-right text-xs text-status-overdue">
          {error}
        </span>
      ) : null}
    </span>
  );
}
