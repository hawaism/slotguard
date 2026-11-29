import type { LangGraphRunnableConfig } from "@langchain/langgraph";
import { escalationTemplate, intakeEscalationTemplate } from "../templates";
import type { GraphState, GraphUpdate } from "../state";
import { markRunning } from "./common";

/**
 * Safe branch, template only, no LLM call. Reached either right after Intake (the note doesn't match
 * today's book, so the front desk gets feedback) or after ranking (nobody is eligible).
 */
export async function frontDeskEscalateNode(state: GraphState, config: LangGraphRunnableConfig): Promise<GraphUpdate> {
  markRunning(config, "frontDeskEscalate");
  const escalation =
    state.intake && !state.intake.matched ? intakeEscalationTemplate(state.intake) : escalationTemplate(state.ranking.rows, state.slot.startLabel);
  return {
    escalation,
    activityLog: [{ node: "frontDeskEscalate", text: "frontDeskEscalate: template, 0 LLM calls" }],
  };
}
