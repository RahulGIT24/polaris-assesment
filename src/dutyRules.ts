// Rules that decide whether a single duty is legal.
// To add a rule, write a DutyRule and append it to DUTY_RULES.
// The planner and the validator both use this list.

import type { PlannerConfig } from "./config.js";
import type { Leg } from "./types.js";

/** Returns one message per violation. An empty array means the duty passes this rule. */
export type DutyRule = (legs: readonly Leg[], config: PlannerConfig) => string[];

function consecutivePairs(legs: readonly Leg[]): Array<[Leg, Leg]> {
  const pairs: Array<[Leg, Leg]> = [];
  for (let i = 1; i < legs.length; i++) pairs.push([legs[i - 1]!, legs[i]!]);
  return pairs;
}

/** Minutes from the first departure to the final arrival, including waits. */
export function dutySpan(legs: readonly Leg[]): number {
  return legs[legs.length - 1]!.arrive - legs[0]!.depart;
}

/** Total minutes between consecutive legs. A single-leg duty waits 0. */
export function waitingTime(legs: readonly Leg[]): number {
  return consecutivePairs(legs).reduce((sum, [prev, next]) => sum + (next.depart - prev.arrive), 0);
}

/** Consecutive legs must meet at the same station. */
export const stationsConnect: DutyRule = (legs) =>
  consecutivePairs(legs)
    .filter(([prev, next]) => prev.destination !== next.origin)
    .map(
      ([prev, next]) =>
        `${prev.id} arrives at ${prev.destination} but ${next.id} departs from ${next.origin}`,
    );

/** At least minConnectionMinutes between an arrival and the next departure. */
export const minimumConnection: DutyRule = (legs, config) =>
  consecutivePairs(legs)
    .filter(([prev, next]) => next.depart - prev.arrive < config.minConnectionMinutes)
    .map(
      ([prev, next]) =>
        `${prev.id} -> ${next.id} connection is ${next.depart - prev.arrive} min, minimum is ${config.minConnectionMinutes}`,
    );

/** At most maxDutySpanMinutes from first departure to final arrival. This applies to a single leg too. */
export const maximumSpan: DutyRule = (legs, config) => {
  const span = dutySpan(legs);
  return span > config.maxDutySpanMinutes
    ? [`duty spans ${span} min, maximum is ${config.maxDutySpanMinutes}`]
    : [];
};

export const DUTY_RULES: readonly DutyRule[] = [stationsConnect, minimumConnection, maximumSpan];

export function dutyViolations(
  legs: readonly Leg[],
  config: PlannerConfig,
  rules: readonly DutyRule[] = DUTY_RULES,
): string[] {
  return rules.flatMap((rule) => rule(legs, config));
}

export function isLegalDuty(legs: readonly Leg[], config: PlannerConfig): boolean {
  return dutyViolations(legs, config).length === 0;
}
