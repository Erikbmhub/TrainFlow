import type { StructuralCoverage } from "./exercise-coverage.domain.ts";

type Check = "met" | "unmet" | "unknown";

export type CycleFeasibilityInput = Readonly<{
  // One fixed synthetic scenario, not alternatives to generate or rank.
  sessions?: readonly Readonly<{ day: number; durationMinutes: number; requiredMinutes?: number }>[];
  availableDays?: readonly number[];
  budgetMinutes?: number;
  checks?: Readonly<Record<string, Check>>;
}>;

type Finding = Readonly<{ checkId: string; outcome: "unmet" | "unknown" }>;

export type CycleFeasibility = Readonly<{
  status: "FEASIBILITY_PENDING" | "CYCLE_NOT_VIABLE" | "FIXTURE_VIABILITY_ACCREDITED";
  findings: readonly Finding[];
}>;

function isPositiveInteger(value: number | undefined): value is number {
  return value !== undefined && Number.isSafeInteger(value) && value > 0;
}

function checkSchedule({ sessions, availableDays }: CycleFeasibilityInput): Check {
  if (sessions === undefined || availableDays === undefined) return "unknown";
  if (sessions.length === 0) return "unmet";

  const scheduledDays = new Set(sessions.map(({ day }) => day));
  return scheduledDays.size === sessions.length
    && sessions.every(({ day, durationMinutes }) =>
      isPositiveInteger(day) && availableDays.includes(day) && isPositiveInteger(durationMinutes),
    ) ? "met" : "unmet";
}

function checkBudget({ sessions, budgetMinutes }: CycleFeasibilityInput): Check {
  if (sessions?.some(({ durationMinutes, requiredMinutes }) =>
    requiredMinutes !== undefined
    && (!isPositiveInteger(requiredMinutes) || requiredMinutes > durationMinutes),
  )) return "unmet";

  if (budgetMinutes !== undefined && !isPositiveInteger(budgetMinutes)) return "unmet";
  if (!sessions) return "unknown";
  const total = sessions.reduce((minutes, session) => minutes + session.durationMinutes, 0);
  if (budgetMinutes !== undefined && total > budgetMinutes) return "unmet";
  if (budgetMinutes === undefined || sessions.some((session) => session.requiredMinutes === undefined)) {
    return "unknown";
  }
  return "met";
}

export function evaluateCycleFeasibility(
  coverage: StructuralCoverage,
  input: CycleFeasibilityInput,
): CycleFeasibility {
  if (coverage.status !== "STRUCTURALLY_SUFFICIENT") {
    return { status: "FEASIBILITY_PENDING", findings: [{ checkId: "structuralCoverage", outcome: "unknown" }] };
  }

  const findings: Finding[] = [];
  const checks = new Map<string, Check>([
    ["schedule", checkSchedule(input)],
    ["timeBudget", checkBudget(input)],
  ]);
  const fixtureCheckIds = new Set([
    "stimulusDistribution", "frequency", "complementarity", "recovery", ...coverage.cycleCheckIds,
  ]);
  for (const checkId of fixtureCheckIds) {
    if (!checks.has(checkId)) {
      checks.set(checkId, input.checks && Object.hasOwn(input.checks, checkId)
        ? input.checks[checkId] : "unknown");
    }
  }
  for (const checkId of [...checks.keys()].sort()) {
    const outcome = checks.get(checkId) ?? "unknown";
    if (outcome !== "met") findings.push({ checkId, outcome });
  }
  const status = findings.some((finding) => finding.outcome === "unmet") ? "CYCLE_NOT_VIABLE"
    : findings.length > 0 ? "FEASIBILITY_PENDING"
    : "FIXTURE_VIABILITY_ACCREDITED";
  return { status, findings };
}
