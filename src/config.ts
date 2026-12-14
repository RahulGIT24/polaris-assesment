export interface PlannerConfig {
  crewCount: number;
  minConnectionMinutes: number;
  maxDutySpanMinutes: number;
}

export const DEFAULT_CONFIG: PlannerConfig = {
  crewCount: 2,
  minConnectionMinutes: 15,
  maxDutySpanMinutes: 90,
};

export const BASE_SNAPSHOT = "base";
