"use client";

import { useOptimistic, useState, useTransition } from "react";
import { TILE_ART } from "@/components/home/tiles";
import { SettingsColumn, SettingsColumns, SettingsSection } from "@/components/settings/settings-ui";
import { SwitchTrack } from "@/components/settings/switch-track";
import { setHomeTile } from "@/features/home/actions";
import type { TileChoice, TileKey } from "@/features/home/tiles";

type Flip = { key: TileKey; shown: boolean };

/** One row, all of it the switch (boards Sm). It moves at once and falls back if the save fails. */
function TileSwitch({ tile, flip }: { tile: TileChoice; flip: (to: Flip) => void }) {
  const [error, setError] = useState<string | null>(null);
  const [busy, startTransition] = useTransition();

  const toggle = () =>
    startTransition(async () => {
      flip({ key: tile.key, shown: !tile.shown });
      const res = await setHomeTile(tile.key, !tile.shown);
      setError(res.ok ? null : (res.error ?? "Could not save."));
    });

  return (
    <div className="flex flex-col">
      <button
        type="button"
        role="switch"
        aria-checked={tile.shown}
        disabled={busy}
        onClick={toggle}
        className="flex min-h-16 w-full items-center gap-3 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="flex-1">{tile.label}</span>
        <SwitchTrack on={tile.shown} />
      </button>
      {error ? (
        <p role="alert" className="pb-2 text-xs text-status-overdue">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** What Home shows (C199, C200, C462): the switches, and beside them on a computer the phone's Home they change. */
export function HomeTileChoices({ tiles, titled }: { tiles: TileChoice[]; titled?: boolean }) {
  const [now, flip] = useOptimistic(tiles, (list, to: Flip) => list.map((t) => (t.key === to.key ? { ...t, shown: to.shown } : t)));
  return (
    <SettingsColumns>
      <SettingsColumn>
        <SettingsSection label="What Home shows" titled={titled} note="Electricity is always there. Pick the other parts you want on your phone's Home.">
          {now.length === 0 ? (
            <p className="rounded-2xl border bg-card px-4 py-3.5 text-sm text-muted-foreground">Nothing else is shared with you yet.</p>
          ) : (
            <div className="flex flex-col divide-y divide-raised rounded-2xl border bg-card px-4">
              {now.map((tile) => (
                <TileSwitch key={tile.key} tile={tile} flip={flip} />
              ))}
            </div>
          )}
        </SettingsSection>
      </SettingsColumn>
      <SettingsColumn second className="max-md:hidden">
        <HomePicture tiles={now} />
      </SettingsColumn>
    </SettingsColumns>
  );
}

const bar = "block rounded-full bg-raised";

/** The phone's Home in outline: no figures, only which parts stand on it. The tiles move over when one comes or goes. */
function HomePicture({ tiles }: { tiles: readonly TileChoice[] }) {
  const shown = tiles.filter((t) => t.shown);
  const place = (key: TileKey) => {
    const i = shown.findIndex((t) => t.key === key);
    const alone = i === shown.length - 1 && i % 2 === 0;
    return i < 0 ? null : { left: i % 2 ? "calc(50% + 0.25rem)" : "0%", top: `${Math.floor(i / 2) * 5.5}rem`, width: alone ? "100%" : "calc(50% - 0.25rem)" };
  };
  const rows = Math.ceil(shown.length / 2);
  const move = "motion-safe:transition-all motion-safe:duration-[420ms] motion-safe:ease-[cubic-bezier(.2,.8,.2,1)]";
  return (
    <div role="img" aria-label={`Your phone's Home: electricity${shown.map((t) => `, ${t.label.toLowerCase()}`).join("")} and Next up`} className="mx-auto flex h-[33.5rem] w-[17.5rem] flex-col gap-3 rounded-[2.5rem] border border-white/15 bg-black p-4 pt-7 shadow-[inset_0_0_0_0.25rem_var(--card)]">
      <span className={`${bar} h-3 w-28`} />
      <span className="grid grid-cols-2 gap-2">
        {["idle", "live"].map((m) => (
          <span key={m} className="flex flex-col items-center gap-2.5 rounded-xl border py-3.5">
            <span className="flex gap-1">
              {[0, 1, 2].map((d) => (
                <i key={d} className="h-6 w-4 rounded border bg-raised" />
              ))}
            </span>
            <svg viewBox="0 0 60 18" className="w-16" fill="none" stroke={m === "live" ? "var(--foreground)" : "var(--quiet)"} aria-hidden>
              <ellipse cx="30" cy="8" rx="27" ry="6.5" />
              <path d="M3 8v3c0 3.6 12 6.500 27 6.500S57 14.600 57 11V8" opacity=".5" />
            </svg>
          </span>
        ))}
      </span>
      <span className={`relative block ${move}`} style={{ height: rows ? `${rows * 5.5 - 0.5}rem` : 0, marginBottom: rows ? 0 : "-0.75rem" }}>
        {tiles.map((t) => {
          const at = place(t.key);
          const Art = TILE_ART[t.key];
          return (
            <span key={t.key} className={`absolute flex h-20 flex-col justify-between overflow-hidden rounded-xl border bg-card p-2.5 ${move} ${at ? "" : "scale-90 opacity-0"}`} style={at ?? { left: "25%", top: 0, width: "50%" }}>
              <span className="block origin-top-left scale-[0.62]">
                <Art />
              </span>
              <span className="text-[0.625rem] font-medium">{t.label}</span>
            </span>
          );
        })}
      </span>
      <span className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-hidden rounded-xl border bg-card p-3">
        <span className="text-[0.6875rem] font-semibold">Next up</span>
        {[60, 78, 52, 70, 58, 66].map((w, i) => (
          <span key={i} className="flex items-center justify-between border-t border-raised pt-2.5">
            <i className={`${bar} h-2`} style={{ width: `${w}%` }} />
            <i className={`${bar} h-2 w-6`} />
          </span>
        ))}
      </span>
      <span className="mx-auto h-7 w-36 shrink-0 rounded-full border bg-card" />
    </div>
  );
}
