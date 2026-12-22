"use client";

import { createElement, useOptimistic, useState, useTransition } from "react";
import { SwitchTrack } from "@/components/settings/switch-track";
import { getIcon } from "@/components/shell/icons";
import { setHomeTile } from "@/features/home/actions";
import type { TileChoice } from "@/features/home/tiles";

/** One row, all of it the switch (board H-settings-shared). It moves at once and falls back if the save fails. */
function TileSwitch({ tile }: { tile: TileChoice }) {
  const [shown, setOptimistic] = useOptimistic(tile.shown);
  const [error, setError] = useState<string | null>(null);
  const [busy, startTransition] = useTransition();

  const toggle = () =>
    startTransition(async () => {
      setOptimistic(!shown);
      const res = await setHomeTile(tile.key, !shown);
      setError(res.ok ? null : (res.error ?? "Could not save."));
    });

  return (
    <div className="flex flex-col">
      <button
        type="button"
        role="switch"
        aria-checked={shown}
        disabled={busy}
        onClick={toggle}
        className="flex min-h-[52px] w-full items-center gap-3 text-left text-[15px] outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {createElement(getIcon(tile.icon), { className: "size-5 text-muted-foreground" })}
        <span className="flex-1">{tile.label}</span>
        <SwitchTrack on={shown} />
      </button>
      {error ? (
        <p role="alert" className="pb-2 text-xs text-status-overdue">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function HomeTileSwitches({ tiles }: { tiles: TileChoice[] }) {
  return (
    <>
      {tiles.length > 0 ? (
        <div className="flex flex-col divide-y divide-raised rounded-2xl border bg-card px-4">
          {tiles.map((tile) => (
            <TileSwitch key={tile.key} tile={tile} />
          ))}
        </div>
      ) : null}
      <p className="text-xs text-muted-foreground">The meters always show.</p>
    </>
  );
}
