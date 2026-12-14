import { describe, expect, test } from "vitest";
import { DEFAULT_CONFIG } from "../src/config.js";
import { isLegalDuty } from "../src/dutyRules.js";
import { planDay } from "../src/planner.js";
import { indexLegs, resolveLegs } from "../src/timetable.js";
import type { PlannerInput } from "../src/types.js";
import { leg } from "./helpers.js";

// Four flights, three duties, two crews:
//   A = L1, L2, L3   (longest, but shares legs with both B and C)
//   B = L1, L2
//   C = L3, L4
// Best plan: B + C covers all 4 flights. A on its own only covers 3,
// and nothing else can be added to A without reusing a leg.
const input: PlannerInput = {
  legs: [
    leg("L1", "S1", "S2", 0, 20),
    leg("L2", "S2", "S3", 35, 55),
    leg("L3", "S3", "S4", 70, 90),
    leg("L4", "S4", "S5", 105, 125),
  ],
  proposals: {
    A: ["L1", "L2", "L3"],
    B: ["L1", "L2"],
    C: ["L3", "L4"],
  },
  updates: [],
};

describe("my example: the longest duty blocks better coverage", () => {
  test("all three duties are legal", () => {
    const legs = indexLegs(input.legs);
    for (const legIds of Object.values(input.proposals)) {
      expect(isLegalDuty(resolveLegs(legIds, legs), DEFAULT_CONFIG)).toBe(true);
    }
  });

  test("A shares legs with both B and C, so A cannot be paired with anything", () => {
    const { A, B, C } = input.proposals;
    expect(A!.some((l) => B!.includes(l))).toBe(true);
    expect(A!.some((l) => C!.includes(l))).toBe(true);
  });

  test("the planner chooses B + C and covers all 4 flights", () => {
    const [base] = planDay(input).plans;
    expect([...base!.selected].sort()).toEqual(["B", "C"]);
    expect(base!.uncovered).toEqual([]);
    expect(base!.status).toBe("COMPLETE");
  });
});
