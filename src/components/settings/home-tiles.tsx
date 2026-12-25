"use client";

import { useOptimistic, useState, useTransition } from "react";
import { MeterShape } from "@/components/electricity/meter-shape";
import { Cable } from "@/components/home/cable";
import { Disc } from "@/components/home/disc";
import { pin, sampleArt, type Drawn } from "@/components/home/disc-art";
import { SettingsColumn, SettingsColumns, SettingsSection } from "@/components/settings/settings-ui";
import { SwitchTrack } from "@/components/settings/switch-track";
import { setHomeTile } from "@/features/home/actions";
import { DISC, poseAt } from "@/features/home/disc";
import type { TileChoice, TileKey } from "@/features/home/tiles";
import "@/components/home/home.css";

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

/** What Home shows (C199, C200, C462, C471): the switches, and beside them on a computer the Home they change. */
export function HomeTileChoices({ tiles, titled }: { tiles: TileChoice[]; titled?: boolean }) {
  const [now, flip] = useOptimistic(tiles, (list, to: Flip) => list.map((t) => (t.key === to.key ? { ...t, shown: to.shown } : t)));
  return (
    <SettingsColumns>
      <SettingsColumn>
        <SettingsSection label="What Home shows" titled={titled} note="Electricity and every date are always there. A part you switch off becomes a small pin on a computer, and its tile goes from your phone.">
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

/** Where each part stands on the picture's disc, in places of five from the front. */
const STANDS = { usage: 0, bills: -0.53, vehicles: 0.64, cheques: -1.35 } as const;
const PLACES = 5;
const settle = "motion-safe:transition-[opacity,scale] motion-safe:duration-[420ms] motion-safe:ease-[cubic-bezier(.2,.8,.2,1)]";

function Stood({ art, at, shown }: { art: Drawn; at: number; shown: boolean }) {
  const p = poseAt(at, PLACES);
  const [w, foot] = [art.wide * p.scale, (art.wide * p.scale * art.foot) / art.w];
  return (
    <span
      className={`absolute block ${settle} ${shown ? "" : "scale-[0.4] opacity-0"}`}
      style={{ left: `${50 + p.x - w / 2}cqw`, top: `${DISC.depth + p.y - foot}cqw`, width: `${w}cqw`, aspectRatio: `${art.w} / ${art.h}`, zIndex: p.order, transformOrigin: `50% ${(art.foot / art.h) * 100}%`, filter: `brightness(${(art.lift ?? 1) * p.light})` }}
    >
      {art.node}
    </span>
  );
}

/** The computer's Home in outline: no figures, only which parts stand on the disc and which are pins. */
function HomePicture({ tiles }: { tiles: readonly TileChoice[] }) {
  const pins = tiles.filter((t) => !t.shown).map((t) => t.label.toLowerCase());
  return (
    <div role="img" aria-label={`Your Home on a computer: electricity${tiles.filter((t) => t.shown).map((t) => `, ${t.label.toLowerCase()}`).join("")}${pins.length ? `; as pins: ${pins.join(", ")}` : ""}`} className="home-picture relative flex aspect-[16/10] w-full flex-col overflow-hidden rounded-3xl border bg-black">
      <span className="absolute inset-y-[3%] left-[1.8%] w-[5%] rounded-full border bg-card" />
      <span className="absolute top-[6%] left-[10%] h-[2.6%] w-[16%] rounded-full bg-raised" />
      <div className="home-picture-meters">
        {[0, 1].map((i) => (
          <div key={i} className="relative">
            <MeterShape />
            <Cable place={i} />
          </div>
        ))}
      </div>
      <Disc>
        <Stood art={sampleArt("usage", "home-picture-usage-")} at={STANDS.usage} shown />
        {tiles.map((t) => (
          <span key={t.key}>
            <Stood art={sampleArt(t.key, `home-picture-${t.key}-`)} at={STANDS[t.key]} shown={t.shown} />
            <Stood art={pin(`home-picture-${t.key}-pin-`, t.key, "later")} at={STANDS[t.key]} shown={!t.shown} />
          </span>
        ))}
      </Disc>
    </div>
  );
}
