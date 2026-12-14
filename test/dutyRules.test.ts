import { describe, expect, test } from "vitest";
import { DEFAULT_CONFIG } from "../src/config.js";
import { dutySpan, dutyViolations, isLegalDuty, waitingTime } from "../src/dutyRules.js";
import { leg } from "./helpers.js";

const legal = (...legs: ReturnType<typeof leg>[]) => isLegalDuty(legs, DEFAULT_CONFIG);

describe("connection time (boundary: 15 minutes)", () => {
  test("exactly 15 minutes between legs is legal", () => {
    expect(legal(leg("L1", "A", "B", 0, 20), leg("L2", "B", "C", 35, 55))).toBe(true);
  });

  test("14 minutes between legs is illegal", () => {
    expect(legal(leg("L1", "A", "B", 0, 20), leg("L2", "B", "C", 34, 55))).toBe(false);
  });

  test("a next leg departing before the previous one arrives is illegal", () => {
    expect(legal(leg("L1", "A", "B", 0, 20), leg("L2", "B", "C", 10, 30))).toBe(false);
  });
});

describe("duty span (boundary: 90 minutes, including waits)", () => {
  test("exactly 90 minutes across three legs is legal", () => {
    const legs = [leg("L1", "A", "B", 0, 20), leg("L2", "B", "C", 35, 55), leg("L3", "C", "D", 70, 90)];
    expect(dutySpan(legs)).toBe(90);
    expect(legal(...legs)).toBe(true);
  });

  test("91 minutes is illegal even though every connection is 15 minutes", () => {
    const legs = [leg("L1", "A", "B", 0, 20), leg("L2", "B", "C", 35, 55), leg("L3", "C", "D", 70, 91)];
    expect(legal(...legs)).toBe(false);
    expect(dutyViolations(legs, DEFAULT_CONFIG)).toEqual(["duty spans 91 min, maximum is 90"]);
  });

  test("a single leg of exactly 90 minutes is legal", () => {
    expect(legal(leg("L1", "A", "B", 0, 90))).toBe(true);
  });

  test("a single leg of 91 minutes is illegal", () => {
    expect(legal(leg("L1", "A", "B", 0, 91))).toBe(false);
  });
});

describe("stations", () => {
  test("consecutive legs must meet at the same station", () => {
    const legs = [leg("L1", "A", "B", 0, 20), leg("L2", "C", "D", 35, 55)];
    expect(dutyViolations(legs, DEFAULT_CONFIG)).toEqual(["L1 arrives at B but L2 departs from C"]);
  });
});

describe("waiting time", () => {
  test("sums the gaps between consecutive legs", () => {
    const legs = [leg("L1", "A", "B", 0, 20), leg("L2", "B", "C", 35, 55), leg("L3", "C", "D", 75, 85)];
    expect(waitingTime(legs)).toBe(15 + 20);
  });

  test("is zero for a single leg", () => {
    expect(waitingTime([leg("L1", "A", "B", 0, 20)])).toBe(0);
  });
});
