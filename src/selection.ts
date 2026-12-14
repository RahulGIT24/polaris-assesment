// Chooses the best set of duties for one timetable.
//
// The search tries every set of up to `crewCount` duties that share no leg
// (including the empty set) and keeps the best one under RANKING.
// Because every allowed set is checked, the result is optimal by construction.
// Combinations are built by backtracking, and any branch that would reuse a leg
// is cut immediately.

import type { PlannerConfig } from "./config.js";
import { waitingTime } from "./dutyRules.js";
import type { Duty } from "./types.js";

export interface PlanScore {
  legsCovered: number;
  crews: number;
  waiting: number;
}

/**
 * Ranking criteria, most important first. Each returns a number where lower is better.
 * To add a tie-breaker, append a criterion (and a field to PlanScore if needed).
 */
export const RANKING: ReadonlyArray<(score: PlanScore) => number> = [
  (s) => -s.legsCovered, // 1. cover the most legs
  (s) => s.crews,        // 2. on a tie, use fewer crews
  (s) => s.waiting,      // 3. if still tied, least total waiting between legs
];

/** Negative if `a` is better than `b`, positive if worse, 0 if tied on every criterion. */
export function compareScores(a: PlanScore, b: PlanScore): number {
  for (const criterion of RANKING) {
    const diff = criterion(a) - criterion(b);
    if (diff !== 0) return diff;
  }
  return 0;
}

/** Scores a set of duties. The duties must not share legs. */
export function scoreDuties(duties: readonly Duty[]): PlanScore {
  return {
    legsCovered: duties.reduce((sum, d) => sum + d.legs.length, 0),
    crews: duties.length,
    waiting: duties.reduce((sum, d) => sum + waitingTime(d.legs), 0),
  };
}

/**
 * Calls `visit` once for every set of at most `maxSize` duties that share no leg,
 * starting with the empty set. Duties keep their input order inside each set.
 * `visit` gets a temporary array: copy it to keep it.
 */
export function forEachDisjointCombination(
  duties: readonly Duty[],
  maxSize: number,
  visit: (combination: readonly Duty[]) => void,
): void {
  const chosen: Duty[] = [];
  const usedLegs = new Set<string>();

  const extend = (start: number): void => {
    visit(chosen);
    if (chosen.length === maxSize) return;
    for (let i = start; i < duties.length; i++) {
      const duty = duties[i]!;
      if (duty.legs.some((leg) => usedLegs.has(leg.id))) continue;

      chosen.push(duty);
      duty.legs.forEach((leg) => usedLegs.add(leg.id));
      extend(i + 1);
      chosen.pop();
      duty.legs.forEach((leg) => usedLegs.delete(leg.id));
    }
  };

  extend(0);
}

/**
 * Best set of duties under RANKING. `duties` must already be legal.
 * When sets tie on every criterion, the first one found (in input order) is kept.
 */
export function chooseBestDuties(duties: readonly Duty[], config: PlannerConfig): Duty[] {
  let best: Duty[] = [];
  let bestScore = scoreDuties(best);

  forEachDisjointCombination(duties, config.crewCount, (combination) => {
    const score = scoreDuties(combination);
    if (compareScores(score, bestScore) < 0) {
      best = [...combination];
      bestScore = score;
    }
  });

  return best;
}
