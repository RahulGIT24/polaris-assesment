# Polaris crew planner

Chooses which proposed duties two crews should fly, then replans after each timetable update.
Each plan is checked by a separate validator before it is returned.

TypeScript on Node.js, tested with Vitest. No database, server or optimisation library.

## Requirements

- Node.js 20 or later
- npm

## Setup

```bash
npm ci
```

`.npmrc` sets `legacy-peer-deps=true` to work around an npm 10.9 bug when it resolves Vitest's optional peer dependencies.

## Run the planner on a JSON file

```bash
npm run build
node dist/cli.js plan examples/example-input.json
```

The output is `{"plans": [...]}`: one entry for `base`, then one per update in input order.

## Validate plans against an input

```bash
node dist/cli.js plan examples/example-input.json > plans.json
node dist/cli.js validate examples/example-input.json plans.json
```

This prints `OK` or `FAIL` with reasons for each snapshot. The exit code is `0` if every plan is valid and `1` otherwise.
The validator is also a function, `validatePlan(plan, snapshot, proposals)` in `src/validator.ts`.

## Run the tests

```bash
npm test
```

This type-checks `src` and `test`, then runs Vitest.

`test/decisionsExample.test.ts` checks the changed-time example from DECISIONS.md. The example's input is in `examples/decisions-example.json`, and you can run the planner on it directly:

```bash
node dist/cli.js plan examples/decisions-example.json
```

## Layout

| File | Responsibility |
|---|---|
| `src/types.ts` | Domain types (`Leg`, `Duty`, `Plan`, …) matching the JSON |
| `src/config.ts` | Crew count, 15-minute connection, 90-minute span |
| `src/timetable.ts` | Applying updates and building one timetable snapshot per update |
| `src/dutyRules.ts` | Rules for a single duty (stations, connection time, span) and waiting time |
| `src/selection.ts` | Ranking criteria and the search for the best set of duties |
| `src/validator.ts` | Separately callable plan validator |
| `src/planner.ts` | Base plan and replanning, validating every result |
| `src/cli.ts` | Command-line runner |
| `test/` | Vitest tests |

## How it works

1. **Snapshots.** `buildSnapshots` produces the base timetable, then applies each update on top of the previous one. Changes accumulate.
2. **Legal duties.** For each snapshot, every proposal is checked against `DUTY_RULES`. Illegal duties are dropped for that snapshot only.
3. **Selection.** `chooseBestDuties` enumerates every set of up to `crewCount` legal duties that share no leg, including the empty set. It compares them with `RANKING`: most legs covered, then fewer crews, then least waiting. Partial sets that would reuse a leg are pruned during the backtracking. On a full tie, the first set found in proposal order is kept.
4. **Validation.** `planSnapshot` runs `validatePlan` on its result and throws if it fails.

With the brief's limits (12 proposals, 2 crews), the search visits at most 1 + 12 + 66 = 79 sets.

## Extending

- **A new duty rule:** write a `DutyRule` in `src/dutyRules.ts` and add it to `DUTY_RULES`. The planner and validator both pick it up.
- **A new tie-breaker:** add a field to `PlanScore`, compute it in `scoreDuties`, and append a criterion to `RANKING`.
- **More crews or different limits:** pass a different `PlannerConfig` to `planDay`.
