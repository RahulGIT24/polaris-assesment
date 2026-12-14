# Decisions

## (a) How the code chooses between competing duties

`chooseBestDuties` in `src/selection.ts` tries every set of up to two legal duties that don't share a leg, and drops a set as soon as it would reuse one. It ranks the sets by most legs covered, then fewer crews, then least waiting, and on a full tie it keeps the first one found. Since every valid plan gets checked, it can't miss the best one. The catch is that the number of sets blows up with lots of proposals and crews.

**Example case** (tested in `test/myExample.test.ts`):

| Leg | From | To | Depart | Arrive |
|-----|------|----|--------|--------|
| L1  | S1   | S2 | 0      | 20     |
| L2  | S2   | S3 | 35     | 55     |
| L3  | S3   | S4 | 70     | 90     |
| L4  | S4   | S5 | 105    | 125    |

| Duty | Legs         |
|------|--------------|
| A    | L1, L2, L3   |
| B    | L1, L2       |
| C    | L3, L4       |

Two crews, all duties legal. Result: selected [B, C], uncovered [ ], COMPLETE.

A alone only covers 3 legs, while B + C covers all 4. Picking the longest duty first would grab A, then find that B and C both clash with it, and leave L4 uncovered.

## (b) My changed-time example

| Leg | From | To | Depart | Arrive |
|-----|------|----|--------|--------|
| L1  | A    | B  | 0      | 20     |
| L2  | B    | C  | 35     | 55     |
| L3  | C    | D  | 75     | 90     |
| L4  | D    | E  | 105    | 125    |

Duties: D1 = L1, L2 · D2 = L3, L4 · D3 = L1 · D4 = L2, L3, L4

Before the change the planner picks [D1, D2], COMPLETE, because it waits 30 minutes compared with 35 for D3 + D4. When L1 arrives at 25 instead of 20, the L1 → L2 connection drops from 15 to 10 minutes. That breaks the 15-minute minimum connection rule, so D1 is out and the plan switches to [D3, D4], still COMPLETE. D4 spans exactly 90 minutes, so it stays legal.

## (c) A design choice

I went with checking every combination instead of greedily taking the longest duty first, because greedy can miss better plans, as in the example above. If the search forgot to un-mark legs when it steps back, `forEachDisjointCombination › visits the empty set, every single duty, and every non-overlapping pair` in `test/selection.test.ts` would fail, because it would only visit 3 of the 6 expected sets.
