import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { planDay } from "../src/planner.js";
import type { PlannerInput } from "../src/types.js";

// Test for the changed-time example in DECISIONS.md, question (b).
//
// 1. Put the example's legs, proposals and ONE update in examples/decisions-example.json.
// 2. Fill in the duty IDs DECISIONS.md says are chosen before and after the change.
const EXPECTED_BEFORE: string[] = ["D1", "D2"];
const EXPECTED_AFTER: string[] = ["D3", "D4"];

const input = JSON.parse(
  readFileSync(new URL("../examples/decisions-example.json", import.meta.url), "utf8"),
) as PlannerInput;

const filledIn = input.legs.length > 0;
const sorted = (ids: readonly string[]) => [...ids].sort();

describe.skipIf(!filledIn)("DECISIONS.md example: changing one flight time changes the best plan", () => {
  const { plans } = planDay(input);
  const [before, after] = plans;

  test("the example has exactly one update", () => {
    expect(input.updates).toHaveLength(1);
  });

  test("the update changes exactly one time of an existing leg", () => {
    const update = input.updates[0]!;
    const original = input.legs.find((leg) => leg.id === update.leg);
    expect(original).toBeDefined();
    const changed = [original!.depart !== update.depart, original!.arrive !== update.arrive];
    expect(changed.filter(Boolean)).toHaveLength(1);
  });

  test("before the change, the planner chooses the duties stated in DECISIONS.md", () => {
    expect(sorted(before!.selected)).toEqual(sorted(EXPECTED_BEFORE));
  });

  test("after the change, the planner chooses the duties stated in DECISIONS.md", () => {
    expect(sorted(after!.selected)).toEqual(sorted(EXPECTED_AFTER));
  });

  test("the best plan actually changes", () => {
    expect(sorted(after!.selected)).not.toEqual(sorted(before!.selected));
  });
});

if (!filledIn) test.todo("DECISIONS.md example: fill in examples/decisions-example.json and the expected IDs above");
