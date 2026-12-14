
import { DEFAULT_CONFIG, type PlannerConfig } from "./config.js";
import { isLegalDuty } from "./dutyRules.js";
import { chooseBestDuties } from "./selection.js";
import { buildSnapshots, indexLegs, resolveLegs } from "./timetable.js";
import type { Duty, Plan, PlannerInput, PlannerOutput, Proposals, Snapshot } from "./types.js";
import { validatePlan } from "./validator.js";

export function legalDuties(proposals: Proposals, snapshot: Snapshot, config: PlannerConfig): Duty[] {
  const legIndex = indexLegs(snapshot.legs);
  return Object.entries(proposals)
    .map(([id, legIds]) => ({ id, legs: resolveLegs(legIds, legIndex) }))
    .filter((duty) => isLegalDuty(duty.legs, config));
}

export function planSnapshot(
  snapshot: Snapshot,
  proposals: Proposals,
  config: PlannerConfig = DEFAULT_CONFIG,
): Plan {
  const chosen = chooseBestDuties(legalDuties(proposals, snapshot, config), config);
  const covered = new Set(chosen.flatMap((duty) => duty.legs.map((leg) => leg.id)));
  const uncovered = snapshot.legs.filter((leg) => !covered.has(leg.id)).map((leg) => leg.id);

  const plan: Plan = {
    snapshot: snapshot.name,
    selected: chosen.map((duty) => duty.id),
    uncovered,
    status: uncovered.length === 0 ? "COMPLETE" : "PARTIAL",
  };

  const result = validatePlan(plan, snapshot, proposals, config);
  if (!result.valid) {
    throw new Error(`Planner produced an invalid plan for "${snapshot.name}":\n- ${result.errors.join("\n- ")}`);
  }
  return plan;
}

export function planDay(input: PlannerInput, config: PlannerConfig = DEFAULT_CONFIG): PlannerOutput {
  return {
    plans: buildSnapshots(input).map((snapshot) => planSnapshot(snapshot, input.proposals, config)),
  };
}
