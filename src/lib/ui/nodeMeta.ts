import type { NodeName, Route } from "@/lib/schemas/slotguard";

export const NODE_META: Record<NodeName, { label: string; sub: string; role: string }> = {
  triage: { label: "Intake", sub: "reads the note", role: "Reads the front desk's message and checks that the patient and their doctor are on today's schedule (and notes the treatment and reason). If they don't match, it sends feedback to the front desk and stops. Otherwise it finds waiting-list patients who fit the slot." },
  txMiner: { label: "Revenue Analyst", sub: "prices treatment", role: "Looks up what each patient's treatment is worth and how medically urgent it is. Prices come from the clinic's fee list, never from the AI." },
  benefitsClock: { label: "Insurance Analyst", sub: "checks deadlines", role: "Works out how much insurance coverage each patient can still use, when it expires, and what the patient would pay." },
  labGuardrail: { label: "Safety Reviewer", sub: "can veto", role: "Blocks any patient who can't safely be treated today, such as a crown not back from the lab or required antibiotics not confirmed. Its vetoes cannot be overruled." },
  rankEligible: { label: "Ranking", sub: "fixed rules, no AI", role: "Removes blocked patients, scores the rest with a fixed formula, and decides whether a debate is needed." },
  productionAdvocateOpen: { label: "Revenue Advocate", sub: "opening", role: "Argues for the patient who brings the most revenue and medical urgency." },
  benefitsAdvocateOpen: { label: "Patient Advocate", sub: "opening", role: "Argues for the patient with expiring insurance coverage or the lowest cost to them." },
  productionAdvocateRebut: { label: "Revenue Advocate", sub: "rebuttal", role: "Responds to the other side. May concede if its patient is clearly behind." },
  benefitsAdvocateRebut: { label: "Patient Advocate", sub: "rebuttal", role: "Responds to the other side. May concede if its patient is clearly behind." },
  superiorConductor: { label: "Final Decision", sub: "senior AI", role: "A stronger AI weighs the debate. It may only pick a different patient than the rules if the two are within 5% and it cites a supporting argument." },
  outreachCopy: { label: "Patient Message", sub: "drafts the text", role: "Writes the text message and the front desk's call script. Every dollar figure must match the calculated numbers." },
  frontDeskEscalate: { label: "Front Desk", sub: "no AI", role: "Hands the slot back to the front desk with the reasons: either the note didn't match today's schedule, or nobody can safely take the slot." },
};

export const ALL_NODES = Object.keys(NODE_META) as NodeName[];

export type StepKey = "triage" | "specialists" | "rank" | "openings" | "rebuttals" | "superior" | "outreach" | "escalate";

export const STEP_NODES: Record<StepKey, NodeName[]> = {
  triage: ["triage"],
  specialists: ["txMiner", "benefitsClock", "labGuardrail"],
  rank: ["rankEligible"],
  openings: ["productionAdvocateOpen", "benefitsAdvocateOpen"],
  rebuttals: ["productionAdvocateRebut", "benefitsAdvocateRebut"],
  superior: ["superiorConductor"],
  outreach: ["outreachCopy"],
  escalate: ["frontDeskEscalate"],
};

export function stepOf(node: NodeName): StepKey {
  return (Object.keys(STEP_NODES) as StepKey[]).find((k) => STEP_NODES[k].includes(node))!;
}

/**
 * Steps on the path for a route (before the route is known, the full debate path is assumed).
 * "intake" means the note didn't match today's schedule and the run went straight to the front desk.
 */
export function stepsFor(route: Route | "intake" | null): StepKey[] {
  if (route === "intake") return ["triage", "escalate"];
  const head: StepKey[] = ["triage", "specialists", "rank"];
  if (route === "escalate") return [...head, "escalate"];
  if (route === "single" || route === "consensus") return [...head, "superior", "outreach"];
  return [...head, "openings", "rebuttals", "superior", "outreach"];
}

export const SMART_TIER_NODES: ReadonlySet<NodeName> = new Set<NodeName>(["productionAdvocateRebut", "benefitsAdvocateRebut", "superiorConductor"]);

export const AGENT_CALLS: Record<Route, { haiku: number; sonnet: number }> = {
  debate: { haiku: 7, sonnet: 3 },
  consensus: { haiku: 5, sonnet: 1 },
  single: { haiku: 5, sonnet: 1 },
  escalate: { haiku: 4, sonnet: 0 },
};
