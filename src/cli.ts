import { readFileSync } from "node:fs";
import { planDay } from "./planner.js";
import { buildSnapshots } from "./timetable.js";
import type { PlannerInput, PlannerOutput } from "./types.js";
import { validatePlan } from "./validator.js";

const USAGE = `Usage:
  node dist/cli.js plan <input.json>
  node dist/cli.js validate <input.json> <plans.json>`;

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, "utf8")) as T;
}

function runValidate(input: PlannerInput, output: PlannerOutput): number {
  const snapshots = buildSnapshots(input);
  let ok = true;

  if (output.plans.length !== snapshots.length) {
    console.log(`FAIL: ${output.plans.length} plans given, expected ${snapshots.length} (base + one per update)`);
    ok = false;
  }

  snapshots.forEach((snapshot, i) => {
    const plan = output.plans[i];
    if (plan === undefined) return;
    const result = validatePlan(plan, snapshot, input.proposals);
    if (result.valid) {
      console.log(`OK   ${snapshot.name}`);
    } else {
      ok = false;
      console.log(`FAIL ${snapshot.name}`);
      result.errors.forEach((error) => console.log(`     - ${error}`));
    }
  });

  return ok ? 0 : 1;
}

function main(args: string[]): number {
  const [command, ...files] = args;

  if (command === "plan" && files.length === 1) {
    const output = planDay(readJson<PlannerInput>(files[0]!));
    console.log(JSON.stringify(output, null, 2));
    return 0;
  }

  if (command === "validate" && files.length === 2) {
    return runValidate(readJson<PlannerInput>(files[0]!), readJson<PlannerOutput>(files[1]!));
  }

  console.error(USAGE);
  return 2;
}

process.exitCode = main(process.argv.slice(2));
