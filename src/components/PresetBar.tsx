"use client";

import { Fragment, type ReactNode } from "react";
import type { Preset } from "@/lib/fixtures/presets";

const DETAILS_ID = "situation-details";

/**
 * `grid-flow-dense` lets the full-width details slot sit directly below the selected card's row
 * while the cards after it back-fill that row. The track minimum caps the column count at the
 * number of presets: a full-width item stops `auto-fit` from collapsing empty tracks, which would
 * otherwise shrink the cards whenever the details are open.
 */
export function PresetBar({
  presets,
  selectedId,
  expanded,
  details,
  onSelect,
  disabled,
}: {
  presets: readonly Preset[];
  selectedId: string | null;
  expanded: boolean;
  details: ReactNode;
  onSelect: (p: Preset) => void;
  disabled?: boolean;
}) {
  return (
    <div
      role="group"
      aria-label="Situations"
      className="grid grid-flow-dense gap-x-4 gap-y-5"
      style={{ gridTemplateColumns: `repeat(auto-fit, minmax(max(260px, calc((100% - ${presets.length - 1}rem) / ${presets.length} - 1px)), 1fr))` }}
    >
      {presets.map((p) => {
        const active = p.id === selectedId;
        const open = active && expanded;
        return (
          <Fragment key={p.id}>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onSelect(p)}
              aria-pressed={active}
              aria-expanded={active ? open : undefined}
              aria-controls={open ? DETAILS_ID : undefined}
              className={`group relative flex cursor-pointer flex-col gap-2 rounded-[var(--r-lg)] border p-6 pr-14 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-60 ${
                active ? "border-accent bg-accent-bg" : "border-line bg-surface hover:border-accent hover:bg-accent-bg/40"
              } ${open ? "after:absolute after:top-full after:left-1/2 after:h-[calc(1.25rem+2px)] after:w-0.5 after:-translate-x-1/2 after:bg-accent" : "lift"}`}
            >
              <span
                aria-hidden="true"
                className={`absolute top-6 right-6 flex h-6 w-6 items-center justify-center rounded-full border-2 text-xs font-bold ${
                  active ? "border-accent bg-accent text-on-accent" : "border-line-strong group-hover:border-accent"
                }`}
              >
                {active ? "✓" : null}
              </span>
              <span className="text-xs font-semibold text-accent">{p.tag}</span>
              <span className="text-lg leading-snug font-semibold">{p.title}</span>
              <span className={`text-sm ${active ? "text-accent-bg-text" : "text-muted"}`}>{p.whatToWatch}</span>
              <span className="mt-auto pt-1 text-xs font-medium text-accent-text">
                {active ? (open ? "Selected · Hide details" : "Selected · Show details") : "Click to select →"}
              </span>
            </button>
            {open ? (
              <div id={DETAILS_ID} className="in col-span-full">
                {details}
              </div>
            ) : null}
          </Fragment>
        );
      })}
    </div>
  );
}
