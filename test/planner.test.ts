import { describe, expect, test } from "vitest";
import { planDay } from "../src/planner.js";
import { buildSnapshots } from "../src/timetable.js";
import type { PlannerInput } from "../src/types.js";
import { exampleInput, leg } from "./helpers.js";

describe("worked example from the brief", () => {
  const { plans } = planDay(exampleInput());

  test("returns base, then one plan per update", () => {
    expect(plans.map((p) => p.snapshot)).toEqual(["base", "delay-L3"]);
  });

  test("base: P1 (exactly 90 min) and P4 cover all legs", () => {
    expect([...plans[0]!.selected].sort()).toEqual(["P1", "P4"]);
    expect(plans[0]!.uncovered).toEqual([]);
    expect(plans[0]!.status).toBe("COMPLETE");
  });

  test("delay-L3: P1 now spans 95 min, so four legs are covered with P4 and P2 or P3", () => {
    const plan = plans[1]!;
    // The brief says P2+P4 and P3+P4 score equally well, so accept either.
    expect([["P2", "P4"], ["P3", "P4"]]).toContainEqual([...plan.selected].sort());
    const expectedUncovered = plan.selected.includes("P2") ? ["L3"] : ["L1"];
    expect(plan.uncovered).toEqual(expectedUncovered);
    expect(plan.status).toBe("PARTIAL");
  });
});

describe("replanning", () => {
  test("updates accumulate: each applies on top of the previous one", () => {
    const input = exampleInput();
    input.updates = [
      { name: "L1-later", leg: "L1", depart: 5, arrive: 20 },  // P1 now 5 -> 90
      { name: "L3-later", leg: "L3", depart: 70, arrive: 95 }, // P1 now 5 -> 95 = 90 min
    ];
    const { plans } = planDay(input);

    // If L3-later were applied to the base timetable instead, P1 would span 0 -> 95 = 95 min.
    expect(plans.map((p) => p.status)).toEqual(["COMPLETE", "COMPLETE", "COMPLETE"]);
    expect([...plans[2]!.selected].sort()).toEqual(["P1", "P4"]);
  });

  test("does not modify the input timetable", () => {
    const input = exampleInput();
    const before = structuredClone(input);
    planDay(input);
    expect(input).toEqual(before);
  });

  test("buildSnapshots keeps the base timetable and one per update", () => {
    const snapshots = buildSnapshots(exampleInput());
    expect(snapshots.map((s) => s.name)).toEqual(["base", "delay-L3"]);
    expect(snapshots[0]!.legs.find((l) => l.id === "L3")!.arrive).toBe(90);
    expect(snapshots[1]!.legs.find((l) => l.id === "L3")!.arrive).toBe(95);
  });
});

describe("empty inputs", () => {
  test("an empty timetable is COMPLETE", () => {
    const input: PlannerInput = { legs: [], proposals: {}, updates: [] };
    expect(planDay(input)).toEqual({
      plans: [{ snapshot: "base", selected: [], uncovered: [], status: "COMPLETE" }],
    });
  });

  test("no proposals leaves every leg uncovered", () => {
    const input: PlannerInput = {
      legs: [leg("L1", "A", "B", 0, 20), leg("L2", "C", "D", 0, 20)],
      proposals: {},
      updates: [],
    };
    expect(planDay(input).plans).toEqual([
      { snapshot: "base", selected: [], uncovered: ["L1", "L2"], status: "PARTIAL" },
    ]);
  });

  test("no legal proposals leaves every leg uncovered", () => {
    const input: PlannerInput = {
      legs: [leg("L1", "A", "B", 0, 100)],
      proposals: { P1: ["L1"] },
      updates: [],
    };
    expect(planDay(input).plans[0]).toEqual({
      snapshot: "base",
      selected: [],
      uncovered: ["L1"],
      status: "PARTIAL",
    });
  });
});
