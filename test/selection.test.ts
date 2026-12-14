import { describe, expect, test } from "vitest";
import { DEFAULT_CONFIG } from "../src/config.js";
import { isLegalDuty } from "../src/dutyRules.js";
import { chooseBestDuties, forEachDisjointCombination, scoreDuties } from "../src/selection.js";
import { duty, ids, leg } from "./helpers.js";

describe("chooseBestDuties", () => {
  test("taking the longest duty first loses coverage", () => {
    const L1 = leg("L1", "A", "B", 0, 20);
    const L2 = leg("L2", "B", "C", 35, 55);
    const L3 = leg("L3", "C", "D", 70, 85);
    const L4 = leg("L4", "D", "E", 100, 120);
    const L5 = leg("L5", "E", "F", 135, 150);

    const longest = duty("LONG", [L2, L3, L4]); // 3 legs, but blocks both others
    const left = duty("LEFT", [L1, L2]);
    const right = duty("RIGHT", [L4, L5]);
    const duties = [longest, left, right];
    duties.forEach((d) => expect(isLegalDuty(d.legs, DEFAULT_CONFIG)).toBe(true));

    // Greedy picks LONG, then LEFT and RIGHT both overlap it, so it stops at 3 legs.
    expect(left.legs.some((l) => longest.legs.includes(l))).toBe(true);
    expect(right.legs.some((l) => longest.legs.includes(l))).toBe(true);

    const chosen = chooseBestDuties(duties, DEFAULT_CONFIG);
    expect(ids(chosen)).toEqual(["LEFT", "RIGHT"]);
    expect(scoreDuties(chosen).legsCovered).toBe(4);
  });

  test("on equal coverage, prefers fewer crews (even with more waiting)", () => {
    const L1 = leg("L1", "A", "B", 0, 20);
    const L2 = leg("L2", "B", "C", 35, 55);
    const L3 = leg("L3", "C", "D", 70, 90);
    const duties = [duty("FIRST", [L1]), duty("REST", [L2, L3]), duty("ALL", [L1, L2, L3])];

    expect(ids(chooseBestDuties(duties, DEFAULT_CONFIG))).toEqual(["ALL"]);
  });

  test("on equal coverage and crews, prefers least waiting", () => {
    const L1 = leg("L1", "A", "B", 0, 20);
    const early = leg("L2", "B", "C", 35, 55); // 15 min wait after L1
    const late = leg("L3", "B", "D", 50, 70);  // 30 min wait after L1
    const duties = [duty("SLOW", [L1, late]), duty("FAST", [L1, early])];

    expect(ids(chooseBestDuties(duties, DEFAULT_CONFIG))).toEqual(["FAST"]);
  });

  test("never selects more duties than there are crews", () => {
    const duties = [
      duty("D1", [leg("L1", "A", "B", 0, 20)]),
      duty("D2", [leg("L2", "C", "D", 0, 20)]),
      duty("D3", [leg("L3", "E", "F", 0, 20)]),
    ];
    expect(chooseBestDuties(duties, DEFAULT_CONFIG)).toHaveLength(2);
    expect(chooseBestDuties(duties, { ...DEFAULT_CONFIG, crewCount: 3 })).toHaveLength(3);
  });

  test("returns no duties when none are available", () => {
    expect(chooseBestDuties([], DEFAULT_CONFIG)).toEqual([]);
  });
});

describe("forEachDisjointCombination", () => {
  test("visits the empty set, every single duty, and every non-overlapping pair", () => {
    const shared = leg("S", "A", "B", 0, 20);
    const duties = [
      duty("X", [shared]),
      duty("Y", [shared, leg("T", "B", "C", 35, 55)]),
      duty("Z", [leg("U", "Q", "R", 0, 20)]),
    ];
    const seen: string[] = [];
    forEachDisjointCombination(duties, 2, (c) => seen.push(ids(c).join("+")));

    // X+Y is skipped because they share leg S.
    expect(seen).toEqual(["", "X", "X+Z", "Y", "Y+Z", "Z"]);
  });
});
