// Domain types. Field names match the input and output JSON exactly.

/** One flight from an origin station to a destination station. Times are minutes from midnight. */
export interface Leg {
  id: string;
  origin: string;
  destination: string;
  depart: number;
  arrive: number;
}

/** Duty ID -> ordered list of leg IDs, as supplied by the planner. */
export type Proposals = Record<string, string[]>;

/** Replacement times for one leg. Updates are applied in order and accumulate. */
export interface Update {
  name: string;
  leg: string;
  depart: number;
  arrive: number;
}

export interface PlannerInput {
  legs: Leg[];
  proposals: Proposals;
  updates: Update[];
}

export type PlanStatus = "COMPLETE" | "PARTIAL";

export interface Plan {
  snapshot: string;
  selected: string[];
  uncovered: string[];
  status: PlanStatus;
}

export interface PlannerOutput {
  plans: Plan[];
}

/** A named timetable: "base", or the timetable after a named update. */
export interface Snapshot {
  name: string;
  legs: Leg[];
}

/** A proposed duty with its leg IDs resolved against one snapshot's timetable. */
export interface Duty {
  id: string;
  legs: Leg[];
}
