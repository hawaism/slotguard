"use client";

import type { Preset } from "@/lib/fixtures/presets";
import { LAB_CASES, PATIENTS } from "@/lib/fixtures/syntheticClinic";
import { NOTE_MAX_CHARS, type LabStatus } from "@/lib/schemas/slotguard";
import { DATE_OPTIONS, LAB_OPTIONS, type WhatIfDraft } from "@/lib/ui/whatIf";
import { Collapsible, Pill, selectCls } from "./ui";

const checkCls = "h-5 w-5 shrink-0 accent-[var(--accent)]";
const chipCls = "inline-flex min-h-9 items-center rounded-[18px] border border-line-strong px-3 text-xs text-foreground hover:bg-surface-2";

/** Example notes that exercise the Intake check: someone not on today's book, and the right patient with the wrong doctor. */
function exampleNotes(preset: Preset): { label: string; note: string }[] {
  const unknown = /\b(Mrs?|Ms|Miss)\.?\s+[A-Z][a-z]+/.test(preset.note)
    ? preset.note.replace(/\b(Mrs?|Ms|Miss)\.?\s+[A-Z][a-z]+/, "$1. Connor")
    : `Mrs. Connor cxl'd her appointment — out of town`;
  const wrongDoc = /\bDr\.?\s+[A-Z][a-z]+/.test(preset.note)
    ? preset.note.replace(/\bDr\.?\s+[A-Z][a-z]+/, "Dr. Patel")
    : preset.note.replace(/\b[A-Z][a-z]+\s*\((?:RDH|hygienist)\)/, "Dr. Patel");
  return [
    { label: "Patient not on today's book", note: unknown },
    { label: "Wrong doctor", note: wrongDoc },
  ];
}

export function WhatIfPanel({
  preset,
  draft,
  modified,
  onChange,
  onRestore,
}: {
  preset: Preset;
  draft: WhatIfDraft;
  modified: boolean;
  onChange: (d: WhatIfDraft) => void;
  onRestore: () => void;
}) {
  const dateOptions = DATE_OPTIONS.some((o) => o.value === draft.asOfDate) ? DATE_OPTIONS : [...DATE_OPTIONS, { value: draft.asOfDate, label: draft.asOfDate }];

  return (
    <Collapsible title="Change the facts and run again" trailing={<Pill tone={modified ? "accent" : "neutral"}>{modified ? "Facts changed" : "Original facts"}</Pill>}>
      <div className="flex flex-col gap-5">
        <label className="flex flex-col gap-1.5">
          <span className="text-sm">What the front desk typed</span>
          <textarea
            className="min-h-24 w-full resize-y rounded-[var(--r-md)] border border-line-strong bg-surface px-4 py-3 font-mono text-sm text-foreground"
            value={draft.note}
            aria-describedby="note-help"
            aria-invalid={draft.note.trim() === "" || draft.note.length > NOTE_MAX_CHARS}
            onChange={(e) => onChange({ ...draft, note: e.target.value })}
            placeholder="e.g. Mrs. Williams cxl'd her 8am crown prep w/ Dr. Mitchell, 90 min — has a fever"
          />
          <span id="note-help" className="flex flex-wrap justify-between gap-2 text-xs text-muted">
            <span>Include the patient, their doctor, the treatment and why they cancelled. The Intake agent checks the patient and doctor against today&apos;s schedule first; if they don&apos;t match, it sends feedback to the front desk instead of filling the slot.</span>
            <span className={draft.note.length > NOTE_MAX_CHARS ? "text-bad" : undefined}>
              {draft.note.length}/{NOTE_MAX_CHARS}
            </span>
          </span>
          {draft.note.trim() === "" ? <span className="text-xs text-bad">Type the front desk&apos;s message to run.</span> : null}
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-subtle">Try:</span>
          {exampleNotes(preset).map((ex) => (
            <button key={ex.label} type="button" className={chipCls} onClick={() => onChange({ ...draft, note: ex.note })}>
              {ex.label}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-6">
          <div className="flex flex-col gap-4">
            {Object.entries(draft.labCaseStatuses).map(([labId, status]) => {
              const patient = PATIENTS[LAB_CASES[labId].patientId];
              return (
                <label key={labId} className="flex flex-col gap-1.5">
                  <span className="text-sm">Has the lab delivered {patient.firstName}&apos;s crown?</span>
                  <select
                    className={selectCls}
                    value={status}
                    onChange={(e) => onChange({ ...draft, labCaseStatuses: { ...draft.labCaseStatuses, [labId]: e.target.value as LabStatus } })}
                  >
                    {LAB_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </label>
              );
            })}
            {Object.entries(draft.premedConfirmations).map(([pid, confirmed]) => (
              <label key={pid} className="flex min-h-11 items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  className={checkCls}
                  checked={confirmed}
                  onChange={(e) => onChange({ ...draft, premedConfirmations: { ...draft.premedConfirmations, [pid]: e.target.checked } })}
                />
                {PATIENTS[pid].firstName} has confirmed taking the required antibiotics
              </label>
            ))}
            <label className="flex flex-col gap-1.5">
              <span className="text-sm">Today&apos;s date (most insurance coverage resets January 1)</span>
              <select className={selectCls} value={draft.asOfDate} onChange={(e) => onChange({ ...draft, asOfDate: e.target.value })}>
                {dateOptions.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <fieldset className="flex flex-col gap-1">
            <legend className="mb-1 text-sm">Who&apos;s on the waiting list</legend>
            {preset.candidateIds.map((id) => {
              const p = PATIENTS[id];
              const checked = draft.candidateIds.includes(id);
              return (
                <label key={id} className="flex min-h-11 items-center gap-3 text-sm">
                  <input
                    type="checkbox"
                    className={checkCls}
                    checked={checked}
                    onChange={(e) =>
                      onChange({ ...draft, candidateIds: preset.candidateIds.filter((x) => (x === id ? e.target.checked : draft.candidateIds.includes(x))) })
                    }
                  />
                  <span>
                    {p.name}: <span className="text-muted">{p.plainProcedure}</span>
                  </span>
                </label>
              );
            })}
            {draft.candidateIds.length === 0 ? <span className="text-xs text-bad">Keep at least one patient on the list.</span> : null}
          </fieldset>
        </div>
        {modified ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-muted">You changed the facts, so this preset&apos;s expected result no longer applies.</span>
            <button type="button" onClick={onRestore} className="ml-auto inline-flex min-h-11 items-center rounded-[22px] px-4 text-sm text-accent-text hover:bg-accent-bg">
              Restore original facts
            </button>
          </div>
        ) : null}
      </div>
    </Collapsible>
  );
}
