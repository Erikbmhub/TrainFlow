import type { CompletionPolicy, PrescriptionPolicy } from "./sport-prescription.types.ts";

type CriterionResult = Readonly<{
  id: string;
  importance: "required" | "preferred";
  status: "SATISFIED" | "UNMET" | "INSUFFICIENT_DATA";
  actual: number | null;
  expected: number;
}>;

type WeekFacts = Readonly<{
  week: number;
  needs: ReadonlySet<string>;
  budgets: readonly Readonly<{ total: number; max: number }>[];
  regions: ReadonlyMap<string, Readonly<{
    exposureDays: ReadonlySet<number>;
    functionalDays: ReadonlySet<number>;
  }>>;
}>;

export function validCompletionPolicy(policy: Extract<PrescriptionPolicy, { schemaVersion: 2 }>): boolean {
  const { completion, needs } = policy;
  if (typeof completion?.version !== "string" || !completion.version.trim() || completion.scope !== "SYNTHETIC_ONLY"
    || !Array.isArray(completion.criteria) || completion.criteria.some((criterion) => !criterion)) return false;

  const ids = new Set(completion.criteria.map(({ id }) => id));
  const hasRequired = (kind: "sessions" | "session_time") =>
    completion.criteria.filter((criterion) => criterion.kind === kind && criterion.importance === "required").length === 1;

  return ids.size === completion.criteria.length && hasRequired("sessions") && hasRequired("session_time")
    && completion.criteria.every((criterion) => {
      if (typeof criterion.id !== "string" || !criterion.id.trim()
        || !["required", "preferred"].includes(criterion.importance)) return false;
      switch (criterion.kind) {
        case "need": return Object.hasOwn(needs, criterion.needId);
        case "frequency": return typeof criterion.region === "string" && Boolean(criterion.region.trim())
          && ["muscular", "functional"].includes(criterion.channel)
          && Number.isSafeInteger(criterion.minDays) && criterion.minDays >= 1 && criterion.minDays <= 7;
        case "group_frequency": return typeof criterion.groupId === "string" && Boolean(criterion.groupId.trim())
          && criterion.importance === "required" && criterion.minDays === 2
          && Array.isArray(criterion.regions) && criterion.regions.length > 0
          && new Set(criterion.regions).size === criterion.regions.length
          && criterion.regions.every((region: unknown) => typeof region === "string" && Boolean(region.trim()));
        case "sessions": return Number.isSafeInteger(criterion.count) && criterion.count >= 1 && criterion.count <= 7;
        case "session_time": return Number.isSafeInteger(criterion.maxSeconds) && criterion.maxSeconds >= 1;
        default: return false;
      }
    });
}

export function evaluatePrescriptionCompleteness(
  policy: PrescriptionPolicy, weeks: readonly WeekFacts[], canEvaluate: boolean,
) {
  if (policy.schemaVersion === 1 || !canEvaluate) return { status: "NOT_EVALUATED" as const };

  const reports = weeks.map(({ week, needs, budgets, regions }) => {
    const criteria = policy.completion.criteria.map((criterion): CriterionResult => {
      const base = { id: criterion.id, importance: criterion.importance };
      switch (criterion.kind) {
        case "need": {
          const satisfied = needs.has(criterion.needId);
          return { ...base, status: satisfied ? "SATISFIED" : "UNMET", actual: Number(satisfied), expected: 1 };
        }
        case "frequency": {
          const { region, channel, minDays } = criterion;
          if (!Object.hasOwn(policy.frequency.regions, region) || policy.frequency.regions[region] !== "applicable")
            return { ...base, status: "INSUFFICIENT_DATA", actual: null, expected: minDays };
          const volume = regions.get(region);
          const actual = (channel === "functional" ? volume?.functionalDays.size : volume?.exposureDays.size) ?? 0;
          return { ...base, status: actual >= minDays ? "SATISFIED" : "UNMET", actual, expected: minDays };
        }
        case "group_frequency": {
          const days = new Set<number>();
          let unknown = false;
          for (const region of criterion.regions) {
            if (!Object.hasOwn(policy.frequency.regions, region) || policy.frequency.regions[region] !== "applicable") {
              unknown = true;
              continue;
            }
            for (const day of regions.get(region)?.exposureDays ?? []) days.add(day);
          }
          const expected = criterion.minDays;
          if (days.size >= expected) return { ...base, status: "SATISFIED", actual: days.size, expected };
          if (unknown) return { ...base, status: "INSUFFICIENT_DATA", actual: null, expected };
          return { ...base, status: "UNMET", actual: days.size, expected };
        }
        case "sessions":
          return {
            ...base, status: budgets.length === criterion.count ? "SATISFIED" : "UNMET",
            actual: budgets.length, expected: criterion.count,
          };
        case "session_time": {
          if (!budgets.length)
            return { ...base, status: "INSUFFICIENT_DATA", actual: null, expected: criterion.maxSeconds };
          const fits = budgets.every(({ total, max }) => total <= Math.min(max, criterion.maxSeconds));
          return {
            ...base, status: fits ? "SATISFIED" : "UNMET",
            actual: Math.max(...budgets.map(({ total }) => total)), expected: criterion.maxSeconds,
          };
        }
      }
    });
    return { week, criteria };
  });
  const required = reports.flatMap(({ criteria }) => criteria.filter(({ importance }) => importance === "required"));
  const status = required.some(({ status }) => status === "UNMET") ? "INCOMPLETE"
    : required.some(({ status }) => status === "INSUFFICIENT_DATA") ? "INSUFFICIENT_DATA"
    : "COMPLETE";

  return { status, policyVersion: policy.completion.version, weeks: reports } as const;
}
