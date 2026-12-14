import { describe, expect, test } from "vitest";
import { buildSnapshots } from "../src/timetable.js";
import type { Plan, Proposals, Snapshot } from "../src/types.js";
import { validatePlan } from "../src/validator.js";
import { exampleInput } from "./helpers.js";

const input = exampleInput();
const [base, delayL3] = buildSnapshots(input) as [Snapshot, Snapshot];

function plan(snapshot: string, selected: string[], uncovered: string[], status: Plan["status"]): Plan {
  return { snapshot, selected, uncovered, status };
}

function expectRejected(p: Plan, snapshot: Snapshot, message: string, proposals: Proposals = input.proposals) {
  const result = validatePlan(p, snapshot, proposals);
  expect(result.valid).toBe(false);
  expect(result.errors).toContainEqual(expect.stringContaining(message));
}

describe("a plan that becomes invalid after an update", () => {
  test("P1 + P4 is valid at base", () => {
    expect(validatePlan(plan("base", ["P1", "P4"], [], "COMPLETE"), base, input.proposals)).toEqual({
      valid: true,
      errors: [],
    });
  });

  test("the same duties are rejected after delay-L3 because P1 now spans 95 minutes", () => {
    expectRejected(
      plan("delay-L3", ["P1", "P4"], [], "COMPLETE"),
      delayL3,
      'Duty "P1" is not legal: duty spans 95 min, maximum is 90',
    );
  });
});

describe("accepts", () => {
  test("a legal plan even when a better one exists", () => {
    const result = validatePlan(plan("base", ["P2"], ["L3", "L4", "L5"], "PARTIAL"), base, input.proposals);
    expect(result).toEqual({ valid: true, errors: [] });
  });

  test("selected and uncovered in any order", () => {
    const result = validatePlan(plan("delay-L3", ["P4", "P3"], ["L1"], "PARTIAL"), delayL3, input.proposals);
    expect(result.valid).toBe(true);
  });
});

describe("rejects", () => {
  test("a wrong snapshot label", () => {
    expectRejected(plan("delay-L3", ["P1", "P4"], [], "COMPLETE"), base, 'Snapshot is "delay-L3", expected "base"');
  });

  test("an unknown duty ID", () => {
    expectRejected(plan("base", ["P9"], ["L1", "L2", "L3", "L4", "L5"], "PARTIAL"), base, 'Unknown duty "P9"');
  });

  test("the same duty selected twice", () => {
    expectRejected(plan("base", ["P4", "P4"], ["L1", "L2", "L3"], "PARTIAL"), base, 'Duty "P4" is selected more than once');
  });

  test("more duties than crews", () => {
    const proposals: Proposals = { S1: ["L1"], S2: ["L2"], S3: ["L4"] };
    expectRejected(plan("base", ["S1", "S2", "S3"], ["L3", "L5"], "PARTIAL"), base, "3 duties selected, but only 2 crews", proposals);
  });

  test("two duties sharing a leg", () => {
    expectRejected(plan("base", ["P1", "P2"], ["L4", "L5"], "PARTIAL"), base, 'Leg "L1" is in both "P1" and "P2"');
  });

  test("an uncovered leg missing from the list", () => {
    expectRejected(plan("base", ["P4"], ["L1", "L2"], "PARTIAL"), base, 'Leg "L3" is not covered but missing from uncovered');
  });

  test("an uncovered leg listed twice", () => {
    expectRejected(plan("base", ["P1"], ["L4", "L5", "L5"], "PARTIAL"), base, 'Uncovered lists leg "L5" more than once');
  });

  test("a covered leg listed as uncovered", () => {
    expectRejected(plan("base", ["P1", "P4"], ["L4"], "PARTIAL"), base, 'Uncovered lists leg "L4", but duty "P4" covers it');
  });

  test("an unknown leg listed as uncovered", () => {
    expectRejected(plan("base", ["P1", "P4"], ["L9"], "PARTIAL"), base, 'Uncovered lists unknown leg "L9"');
  });

  test("COMPLETE when legs are uncovered", () => {
    expectRejected(plan("base", ["P1"], ["L4", "L5"], "COMPLETE"), base, 'Status is "COMPLETE", expected "PARTIAL"');
  });

  test("PARTIAL when every leg is covered", () => {
    expectRejected(plan("base", ["P1", "P4"], [], "PARTIAL"), base, 'Status is "PARTIAL", expected "COMPLETE"');
  });
});
