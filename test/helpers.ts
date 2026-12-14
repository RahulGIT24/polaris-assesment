import { readFileSync } from "node:fs";
import type { Duty, Leg, PlannerInput } from "../src/types.js";

export function leg(id: string, origin: string, destination: string, depart: number, arrive: number): Leg {
  return { id, origin, destination, depart, arrive };
}

export function duty(id: string, legs: Leg[]): Duty {
  return { id, legs };
}

export function ids(duties: readonly Duty[]): string[] {
  return duties.map((d) => d.id);
}

/** The Example input.json from the candidate pack. */
export function exampleInput(): PlannerInput {
  return JSON.parse(
    readFileSync(new URL("../examples/example-input.json", import.meta.url), "utf8"),
  ) as PlannerInput;
}
