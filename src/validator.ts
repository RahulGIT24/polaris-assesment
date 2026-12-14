// Separately callable check of a proposed plan against one snapshot's timetable.
// It checks feasibility and reporting only. It does not check optimality,
// so a legal plan passes even if a better one exists.

import { DEFAULT_CONFIG, type PlannerConfig } from "./config.js";
import { dutyViolations } from "./dutyRules.js";
import { indexLegs, resolveLegs } from "./timetable.js";
import type { Plan, PlanStatus, Proposals, Snapshot } from "./types.js";

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

export function validatePlan(
  plan: Plan,
  snapshot: Snapshot,
  proposals: Proposals,
  config: PlannerConfig = DEFAULT_CONFIG,
): ValidationResult {
  const errors: string[] = [];
  const legIndex = indexLegs(snapshot.legs);

  // 1. Snapshot label
  if (plan.snapshot !== snapshot.name) {
    errors.push(`Snapshot is "${plan.snapshot}", expected "${snapshot.name}"`);
  }

  // 2. Duty IDs: each must be a supplied proposal, and none may repeat
  const dutyIds = new Set<string>();
  for (const id of plan.selected) {
    if (!Object.hasOwn(proposals, id)) errors.push(`Unknown duty "${id}"`);
    else if (dutyIds.has(id)) errors.push(`Duty "${id}" is selected more than once`);
    else dutyIds.add(id);
  }

  // 3. Crew limit: one duty per crew
  if (plan.selected.length > config.crewCount) {
    errors.push(`${plan.selected.length} duties selected, but only ${config.crewCount} crews`);
  }

  // 4. Overlaps and 5. duty legality under this snapshot's times
  const coveredBy = new Map<string, string>(); // leg ID -> duty ID
  for (const dutyId of dutyIds) {
    const legIds = proposals[dutyId]!;
    for (const legId of legIds) {
      const other = coveredBy.get(legId);
      if (other !== undefined) errors.push(`Leg "${legId}" is in both "${other}" and "${dutyId}"`);
      else coveredBy.set(legId, dutyId);
    }
    for (const violation of dutyViolations(resolveLegs(legIds, legIndex), config)) {
      errors.push(`Duty "${dutyId}" is not legal: ${violation}`);
    }
  }

  // 6. Uncovered: every omitted leg exactly once, and nothing else
  const listed = new Set<string>();
  for (const legId of plan.uncovered) {
    if (!legIndex.has(legId)) errors.push(`Uncovered lists unknown leg "${legId}"`);
    else if (listed.has(legId)) errors.push(`Uncovered lists leg "${legId}" more than once`);
    else if (coveredBy.has(legId)) {
      errors.push(`Uncovered lists leg "${legId}", but duty "${coveredBy.get(legId)}" covers it`);
    }
    listed.add(legId);
  }
  const actuallyUncovered = snapshot.legs.filter((leg) => !coveredBy.has(leg.id));
  for (const leg of actuallyUncovered) {
    if (!listed.has(leg.id)) errors.push(`Leg "${leg.id}" is not covered but missing from uncovered`);
  }

  // 7. Status follows actual coverage
  const expectedStatus: PlanStatus = actuallyUncovered.length === 0 ? "COMPLETE" : "PARTIAL";
  if (plan.status !== expectedStatus) {
    errors.push(`Status is "${plan.status}", expected "${expectedStatus}"`);
  }

  return { valid: errors.length === 0, errors };
}
