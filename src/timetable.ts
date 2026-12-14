import { BASE_SNAPSHOT } from "./config.js";
import type { Leg, PlannerInput, Snapshot, Update } from "./types.js";

export type LegIndex = ReadonlyMap<string, Leg>;

export function indexLegs(legs: readonly Leg[]): LegIndex {
  return new Map(legs.map((leg) => [leg.id, leg]));
}

/** Returns a new timetable with one leg's times replaced. The input array is not modified. */
export function applyUpdate(legs: readonly Leg[], update: Update): Leg[] {
  return legs.map((leg) =>
    leg.id === update.leg ? { ...leg, depart: update.depart, arrive: update.arrive } : leg,
  );
}

/**
 * The base timetable, then one timetable per update in input order.
 * Each update is applied on top of the previous one, so changes accumulate.
 */
export function buildSnapshots(input: PlannerInput): Snapshot[] {
  const snapshots: Snapshot[] = [{ name: BASE_SNAPSHOT, legs: input.legs }];
  let legs = input.legs;
  for (const update of input.updates) {
    legs = applyUpdate(legs, update);
    snapshots.push({ name: update.name, legs });
  }
  return snapshots;
}

/** Looks up a duty's legs, keeping the order the proposal gives. */
export function resolveLegs(legIds: readonly string[], index: LegIndex): Leg[] {
  return legIds.map((id) => {
    const leg = index.get(id);
    if (leg === undefined) throw new Error(`Unknown leg "${id}"`);
    return leg;
  });
}
