import type { LangGraphRunnableConfig } from "@langchain/langgraph";
import { invokeStructured } from "@/lib/llm/client";
import type { Provider, Slot, TriageMismatch, TriageOutput } from "@/lib/schemas/slotguard";
import { TriageOutputSchema } from "@/lib/schemas/slotguard";
import { getAsapPool } from "@/lib/tools/asapPool";
import { lookupBookedAppointment } from "@/lib/tools/intakeMatch";
import { summarizeCodes } from "@/lib/tools/scoring";
import { TRIAGE_SYSTEM, contextBlock } from "../prompts";
import { parseNoteDeterministic } from "../templates";
import type { GraphState, GraphUpdate } from "../state";
import { emit, markRunning, resolveGetModel } from "./common";
import { withFallback } from "./withFallback";

function hourOf(label: string | null): number | null {
  if (!label) return null;
  const m = label.match(/(\d{1,2})(?::\d{2})?\s*(am|pm)?/i);
  if (!m) return null;
  const h = parseInt(m[1], 10);
  if (!m[2]) return h;
  return (h % 12) + (m[2].toLowerCase() === "pm" ? 12 : 0);
}

function hourLabel(h: number): string {
  return `${h % 12 === 0 ? 12 : h % 12} ${h < 12 ? "AM" : "PM"}`;
}

/** Field-by-field comparison; the fixture slot is authoritative. */
export function compareTriage(parse: TriageOutput, slot: Slot, provider: Provider): TriageMismatch[] {
  const out: TriageMismatch[] = [];
  if (parse.maxDurationMins === null) {
    out.push({ field: "durationMins", extracted: "not stated", fixture: `${slot.durationMins} min`, plain: `The note doesn't say how long the slot is; the schedule says ${slot.durationMins} minutes.` });
  } else if (parse.maxDurationMins !== slot.durationMins) {
    out.push({ field: "durationMins", extracted: `${parse.maxDurationMins} min`, fixture: `${slot.durationMins} min`, plain: `The note says ${parse.maxDurationMins} minutes, but the schedule says ${slot.durationMins}.` });
  }
  const slotHour = parseInt(slot.startTime.slice(0, 2), 10);
  const h = hourOf(parse.windowLabel);
  if (h === null) {
    out.push({ field: "startTime", extracted: "not stated", fixture: slot.startLabel, plain: `The note doesn't give a time; the schedule says ${slot.startLabel}.` });
  } else if (h !== slotHour) {
    out.push({ field: "startTime", extracted: hourLabel(h), fixture: slot.startLabel, plain: `The note says ${hourLabel(h)}, but the schedule says ${slot.startLabel}.` });
  }
  const firstName = provider.name.replace(/^Dr\.\s*/, "").split(" ")[0].toLowerCase();
  const matchesProvider = parse.allowedProviders.some((p) => {
    const v = p.toLowerCase();
    return v.includes(provider.lastName.toLowerCase()) || v.includes(firstName) || (provider.type === "hygienist" && /hygien|rdh/.test(v)) || (provider.type === "dentist" && /dentist/.test(v));
  });
  if (parse.allowedProviders.length === 0) {
    out.push({ field: "provider", extracted: "not stated", fixture: provider.shortName, plain: `The note doesn't name who the slot is with; the schedule says ${provider.plainName}.` });
  } else if (!matchesProvider) {
    out.push({ field: "provider", extracted: parse.allowedProviders.join(", "), fixture: provider.shortName, plain: `The note names "${parse.allowedProviders.join(", ")}", but the schedule says ${provider.plainName}.` });
  }
  return out;
}

export async function triageNode(state: GraphState, config: LangGraphRunnableConfig): Promise<GraphUpdate> {
  markRunning(config, "triage");
  const { scenario } = state;
  const getModel = resolveGetModel(config);

  const res = await withFallback(
    "triage",
    config,
    () =>
      invokeStructured({
        getModel,
        tier: "fast",
        options: { temperature: 0.1, maxTokens: 350 },
        schema: TriageOutputSchema,
        name: "triage_parse",
        system: TRIAGE_SYSTEM,
        user: contextBlock("Parse this cancellation note.", { note: scenario.note }),
      }),
    () => parseNoteDeterministic(scenario.note),
  );

  const slot = scenario.slot;
  const intake = lookupBookedAppointment(res.value);
  const mismatches = intake.matched ? compareTriage(res.value, slot, scenario.provider) : [];
  // When the note doesn't match today's book, the run stops here: no waiting list is pulled.
  const candidates = intake.matched ? getAsapPool(scenario) : [];
  const intakeLog = intake.matched
    ? `lookupBookedAppointment -> matched ${intake.bookedPatient} with ${intake.bookedProvider}${intake.notes.length ? ` (${intake.notes.length} note${intake.notes.length === 1 ? "" : "s"})` : ""}`
    : `lookupBookedAppointment -> no match: ${intake.reasons.join(" ")}`;

  emit(config, {
    type: "data-tool-result",
    id: "triage:getAsapPool",
    data: {
      node: "triage",
      tool: "getAsapPool",
      summary: `getAsapPool -> ${candidates.map((c) => c.id).join(", ") || "none"}`,
      situation: {
        presetId: scenario.presetId,
        scenarioModified: scenario.scenarioModified,
        asOfDate: scenario.asOfDate,
        note: scenario.note,
        slot,
        provider: scenario.provider,
        triageParse: res.value,
        triageMismatches: mismatches,
        intake,
        candidates: candidates.map((c) => ({ id: c.id, name: c.name, firstName: c.firstName, plainProcedure: c.plainProcedure, codes: summarizeCodes(c.procedureCodes) })),
      },
    },
  });

  return {
    slot,
    triageParse: res.usedFallback ? null : res.value,
    triageMismatches: mismatches,
    intake,
    candidates,
    nodeErrors: res.nodeErrors,
    activityLog: [
      ...res.activityLog,
      { node: "triage", text: intakeLog },
      ...mismatches.map((m) => ({ node: "triage", text: `Triage extracted ${m.field} = ${m.extracted}, fixture says ${m.fixture}; fixture slot used.` })),
      { node: "triage", text: `getAsapPool -> ${candidates.map((c) => c.id).join(", ") || "none"}` },
    ],
  };
}

/** Stops the run when the note doesn't match a booked patient and their doctor. */
export function routeAfterTriage(state: GraphState): "frontDeskEscalate" | ("txMiner" | "benefitsClock" | "labGuardrail")[] {
  return state.intake?.matched ? ["txMiner", "benefitsClock", "labGuardrail"] : "frontDeskEscalate";
}
