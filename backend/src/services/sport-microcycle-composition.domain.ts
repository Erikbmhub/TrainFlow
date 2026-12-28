import { selectionCandidateKey } from "./exercise-selection.domain.ts";
import {
  evaluateSportPlanning,
  type SportPlanningSnapshot,
} from "./sport-planning-evaluation.domain.ts";
import {
  quantitativeHypotheses,
  type QuantitativeMethod,
  type QuantitativePhase,
} from "./sport-quantitative-bands.ts";
import {
  validatePrescriptionPolicy,
  validateSportPrescription,
} from "./sport-prescription-validation.domain.ts";
import type {
  PrescriptionBlock,
  PrescriptionDraft,
  PrescriptionExercise,
  PrescriptionPolicy,
  TracedPrescriptionExercise,
} from "./sport-prescription.types.ts";

type Key = Parameters<typeof selectionCandidateKey>[0];
type Session = Extract<PrescriptionDraft, { schemaVersion: 2 }>["weeks"][number]["sessions"][number];
type Window = Omit<Session, "blocks">;
type NeedRule = Readonly<{
  needId: string;
  method: QuantitativeMethod;
  phase: QuantitativePhase;
  exposures: number;
}>;
type ExerciseDose =
  | Pick<
      Extract<PrescriptionExercise, { method: "resistance" }>,
      "method" | "repetitions" | "load" | "targetRpe"
    >
  | Pick<
      Extract<PrescriptionExercise, { method: "technical" }>,
      "method" | "discipline"
    >;
type Offer = Readonly<{
  needId: string;
  candidate: Key;
  familyId: string;
  contributions: PrescriptionExercise["contributions"];
  availableDays: readonly number[];
  combinationRef: string;
  dose: ExerciseDose;
  relativePercent?: number;
  sets: number;
  workSeconds: number;
  pauseSeconds: number;
  transitionSeconds: number;
}>;
type Pair = Readonly<{
  first: Readonly<{ needId: string; candidate: Key }>;
  second: Readonly<{ needId: string; candidate: Key }>;
  contextRef: string;
  evidenceRef: string;
  transitionSeconds: number;
  pauseSeconds: number;
}>;

export type SyntheticCompositionInput = Readonly<{
  planning: SportPlanningSnapshot;
  current: Parameters<typeof evaluateSportPlanning>[1];
  at: number;
  quantitative: Readonly<{
    schemaVersion: 1;
    hypothesisVersion: string;
    ratification: "SYNTHETIC_ONLY";
    ratificationRef: string;
    prescription: PrescriptionPolicy;
    rules: readonly NeedRule[];
    complementarySetBudget: number;
  }>;
  fixture: Readonly<{
    snapshotRef: string;
    calendar: readonly Window[];
    offers: readonly Offer[];
    pairs: readonly Pair[];
  }>;
}>;

type Placement = Readonly<{ offer: Offer; exercise: TracedPrescriptionExercise }>;
type Issue = Readonly<{ code: string; needId?: string; candidateKey?: string }>;
const boundary = {
  kind: "SYNTHETIC_ONLY",
  operationallyAuthorized: false,
  persistableAsPlan: false,
} as const;

function whole(value: number, min: number): boolean {
  return Number.isSafeInteger(value) && value >= min;
}

function inRange(value: number, range: readonly [number, number]): boolean {
  return Number.isFinite(value) && value >= range[0] && value <= range[1];
}

function sameOffer(left: Pair["first"], right: Offer): boolean {
  return (
    left.needId === right.needId &&
    selectionCandidateKey(left.candidate) ===
      selectionCandidateKey(right.candidate)
  );
}

function bandFor(rule: NeedRule, policy: PrescriptionPolicy) {
  const level = policy.levels.resistance;
  const need = Object.hasOwn(policy.needs, rule.needId)
    ? policy.needs[rule.needId]
    : undefined;
  const row = quantitativeHypotheses.rows.find(
    (row) =>
      row.method === rule.method &&
      row.role === need?.role &&
      row.objectives.includes(policy.objective),
  );
  return level ? row?.levels[level]?.[rule.phase] : undefined;
}

function validCombination(
  offer: Offer,
  band: NonNullable<ReturnType<typeof bandFor>>,
): boolean {
  if (
    !offer.combinationRef.trim() ||
    !whole(offer.workSeconds, 1) ||
    !whole(offer.transitionSeconds, 0) ||
    !whole(offer.sets, 1) ||
    !inRange(offer.sets, band.sets) ||
    !whole(offer.pauseSeconds, 0) ||
    !inRange(offer.pauseSeconds, band.pauseSeconds)
  )
    return false;
  if (offer.dose.method === "technical") {
    return (
      offer.relativePercent === undefined &&
      Boolean(band.workSeconds && inRange(offer.workSeconds, band.workSeconds))
    );
  }
  const { repetitions, targetRpe } = offer.dose;
  return Boolean(
    band.reps &&
    inRange(repetitions.min, band.reps) &&
    inRange(repetitions.max, band.reps) &&
    band.targetRpe &&
    targetRpe &&
    inRange(targetRpe.value, band.targetRpe) &&
    (offer.relativePercent === undefined ||
      (offer.dose.load.unit === "kg" &&
        band.relativePercent &&
        inRange(offer.relativePercent, band.relativePercent))),
  );
}

function pairBlock(
  first: Placement,
  second: Placement,
  input: SyntheticCompositionInput,
): PrescriptionBlock<TracedPrescriptionExercise> | undefined {
  const matching = input.fixture.pairs.filter(
    (pair) =>
      pair.contextRef === input.planning.validity.snapshot.scope.contextRef &&
      sameOffer(pair.first, first.offer) &&
      sameOffer(pair.second, second.offer),
  );
  if (matching.length !== 1) return;
  const [pair] = matching;
  const band = quantitativeHypotheses.superset;
  const compatible = [first, second].every(({ offer, exercise }) => {
    const need = input.quantitative.prescription.needs[offer.needId];
    return (
      need.role === "volume" &&
      exercise.method === "resistance" &&
      inRange(exercise.repetitions.min, band.reps) &&
      inRange(exercise.repetitions.max, band.reps) &&
      exercise.targetRpe &&
      inRange(exercise.targetRpe.value, band.targetRpe) &&
      pair.pauseSeconds >= offer.pauseSeconds
    );
  });
  if (
    !compatible ||
    first.offer.sets !== second.offer.sets ||
    !inRange(first.offer.sets, band.rounds) ||
    !pair.evidenceRef.trim() ||
    !whole(pair.transitionSeconds, 0) ||
    !whole(pair.pauseSeconds, 0) ||
    !inRange(pair.pauseSeconds, band.pauseSeconds)
  )
    return;
  return {
    method: "superset",
    components: [first.exercise, second.exercise],
    betweenRoundsSeconds: pair.pauseSeconds,
    betweenComponentsSeconds: pair.transitionSeconds,
    transitionAfterSeconds: second.offer.transitionSeconds,
    compatibilityEvidenceRef: pair.evidenceRef,
  };
}

function materialize(
  window: Window,
  placements: readonly Placement[],
  input: SyntheticCompositionInput,
): Session {
  const blocks: PrescriptionBlock<TracedPrescriptionExercise>[] = [];
  for (let index = 0; index < placements.length; index++) {
    const first = placements[index];
    const second = placements[index + 1];
    const pair = second && pairBlock(first, second, input);
    if (pair) {
      blocks.push(pair);
      index++;
    } else {
      blocks.push({
        method: "straight",
        exercise: first.exercise,
        betweenRoundsSeconds: first.offer.pauseSeconds,
        transitionAfterSeconds: first.offer.transitionSeconds,
      });
    }
  }
  return { ...window, blocks };
}

function draftFor(
  policy: PrescriptionPolicy,
  sessions: readonly Session[],
): PrescriptionDraft {
  return {
    schemaVersion: policy.schemaVersion,
    policy: { ...policy.key },
    weeks: [{ week: 1, sessions }],
  };
}

export function composeSyntheticMicrocycle(input: SyntheticCompositionInput) {
  const { quantitative, fixture } = input;
  const policy = quantitative.prescription;
  const snapshot = input.planning.validity.snapshot;
  const issues: Issue[] = validatePrescriptionPolicy(policy);
  const reject = <
    Status extends "INVALID_EXPERIMENT" | "STALE_CONTEXT" | "UNCOMPOSABLE",
  >(
    status: Status,
  ) => ({ ...boundary, status, issues });

  if (policy.objective === "hybrid" || policy.objective === "running") {
    issues.push({ code: "DISCIPLINE_NOT_COMPOSED_IN_THIS_BLOCK" });
    return reject("INVALID_EXPERIMENT");
  }
  if (
    quantitative.schemaVersion !== 1 ||
    quantitative.ratification !== "SYNTHETIC_ONLY" ||
    !quantitative.ratificationRef.trim() ||
    quantitative.hypothesisVersion !== quantitativeHypotheses.version ||
    policy.provenance.approval.status !== "draft" ||
    policy.frequency.recovery.status !== "unassessed" ||
    policy.key.id !== snapshot.policy.id ||
    policy.key.version !== snapshot.policy.version ||
    policy.objective !== snapshot.scope.objectiveId ||
    policy.levels.resistance !== snapshot.scope.levelId ||
    fixture.snapshotRef !== snapshot.snapshotRef ||
    !whole(quantitative.complementarySetBudget, 0)
  ) {
    issues.push({ code: "EXPERIMENT_OUT_OF_SCOPE" });
  }
  const calendar = [...fixture.calendar].sort((a, b) => a.day - b.day);
  const days = new Set(calendar.map(({ day }) => day));
  if (
    !days.size ||
    days.size !== calendar.length ||
    calendar.some(
      ({ day, maxSeconds, preparationSeconds, reserveSeconds }) =>
        !whole(day, 1) ||
        day > 7 ||
        !whole(maxSeconds, 1) ||
        !whole(preparationSeconds, 0) ||
        !whole(reserveSeconds, 0),
    )
  )
    issues.push({ code: "INVALID_CALENDAR" });
  const rules = new Map(quantitative.rules.map((rule) => [rule.needId, rule]));
  if (rules.size !== quantitative.rules.length)
    issues.push({ code: "DUPLICATE_QUANTITATIVE_RULE" });
  for (const rule of quantitative.rules) {
    if (
      !bandFor(rule, policy) ||
      !whole(rule.exposures, 1) ||
      rule.exposures > 7
    ) {
      issues.push({
        code: "MISSING_OR_INVALID_QUANTITATIVE_BAND",
        needId: rule.needId,
      });
    }
  }
  if (issues.length) return reject("INVALID_EXPERIMENT");

  const evaluation = evaluateSportPlanning(
    input.planning,
    input.current,
    input.at,
  );
  if (evaluation.status === "STALE_SNAPSHOT") {
    issues.push(...evaluation.freshness.findings.map((code) => ({ code })));
    return reject("STALE_CONTEXT");
  }
  if (evaluation.status === "INCOHERENT_SNAPSHOT") {
    issues.push(...evaluation.issues.map((code) => ({ code })));
    return reject("INVALID_EXPERIMENT");
  }
  const activeNeeds = evaluation.coverage.needs.filter(
    ({ reason }) => reason !== "CONTEXT_NOT_REQUESTED",
  );
  const requiredIds = new Set(
    activeNeeds.filter(({ required }) => required).map(({ needId }) => needId),
  );
  for (const { needId } of activeNeeds) {
    const need = Object.hasOwn(policy.needs, needId)
      ? policy.needs[needId]
      : undefined;
    const scope = evaluation.needs.find((entry) => entry.needId === needId)
      ?.selection?.scope;
    if (
      !need ||
      (scope && scope.stimulusId !== need.stimulusId) ||
      (requiredIds.has(needId) && !rules.has(needId))
    )
      issues.push({ code: "INCOMPLETE_OR_MISMATCHED_NEED", needId });
  }
  if (
    Object.keys(policy.needs).some(
      (needId) =>
        !evaluation.coverage.needs.some((need) => need.needId === needId),
    )
  ) {
    issues.push({ code: "UNRECOGNIZED_PRESCRIPTION_NEED" });
  }
  if (policy.schemaVersion === 2) {
    const requiredCriteria = new Set(policy.completion.criteria.flatMap((criterion) =>
      criterion.kind === "need" && criterion.importance === "required" ? [criterion.needId] : []));
    for (const needId of requiredIds) {
      if (!requiredCriteria.has(needId)) issues.push({ code: "MISSING_REQUIRED_COMPLETION_CRITERION", needId });
    }
  }
  if (issues.length) return reject("INVALID_EXPERIMENT");
  if (
    !requiredIds.size ||
    evaluation.coverage.status !== "STRUCTURALLY_SUFFICIENT"
  ) {
    issues.push({
      code: requiredIds.size ? evaluation.coverage.status : "NO_REQUIRED_NEEDS",
    });
    return { ...reject("UNCOMPOSABLE"), coverage: evaluation.coverage };
  }
  if (evaluation.feasibility.status === "CYCLE_NOT_VIABLE") {
    issues.push({ code: "SUPPLIED_SCENARIO_NOT_VIABLE" });
    return { ...reject("UNCOMPOSABLE"), coverage: evaluation.coverage };
  }

  const orderedOffers = new Map<string, Offer[]>();
  const notices: Issue[] = [];
  for (const rule of quantitative.rules) {
    const selection = evaluation.needs.find(
      ({ needId }) => rule.needId === needId,
    )?.selection;
    const band = bandFor(rule, policy);
    if (selection?.status !== "ORDERED" || !band) continue;
    const offers: Offer[] = [];
    for (const { candidate } of selection.ranking) {
      const matching = fixture.offers.filter((offer) =>
        sameOffer({ needId: rule.needId, candidate }, offer),
      );
      const [offer] = matching;
      if (matching.length === 1 && validCombination(offer, band))
        offers.push(offer);
      else
        notices.push({
          code: "COMBINATION_ABSENT_AMBIGUOUS_OR_OUTSIDE_BAND",
          needId: rule.needId,
          candidateKey: selectionCandidateKey(candidate),
        });
    }
    orderedOffers.set(rule.needId, offers);
  }

  const placed = new Map(calendar.map(({ day }) => [day, [] as Placement[]]));

  const MAX_SEARCH_ATTEMPTS = 10_000;

  let searchAttempts = 0;
  let searchLimitReached = false;

  const rejectionCodes = new Set<string>();

  function* placementOptions(
    needId: string,
    remainingSets: number,
    bounded: boolean,
  ) {
    for (const offer of orderedOffers.get(needId) ?? []) {
      if (offer.sets > remainingSets) continue;

      const previousDays = calendar.filter(({ day }) =>
        placed.get(day)?.some((entry) => entry.offer.needId === needId),
      );

      const distance = (day: number) =>
        previousDays.length
          ? Math.min(
              ...previousDays.map((other) =>
                Math.min(
                  Math.abs(other.day - day),
                  7 - Math.abs(other.day - day),
                ),
              ),
            )
          : 0;

      const windows = calendar.filter(
        ({ day }) =>
          offer.availableDays.includes(day) &&
          !placed
            .get(day)
            ?.some(
              ({ offer: previous }) =>
                previous.needId === needId ||
                selectionCandidateKey(previous.candidate) ===
                  selectionCandidateKey(offer.candidate),
            ),
      );

      windows.sort(
        (a, b) =>
          distance(b.day) - distance(a.day) ||
          (placed.get(a.day)?.length ?? 0) - (placed.get(b.day)?.length ?? 0) ||
          a.day - b.day,
      );

      for (const window of windows) {
        if (bounded) {
          if (searchAttempts >= MAX_SEARCH_ATTEMPTS) {
            searchLimitReached = true;
            return;
          }

          searchAttempts++;
        }

        const occurrenceId = JSON.stringify([1, window.day, needId]);
        const exercise: TracedPrescriptionExercise = {
          ...offer.dose,
          needId,
          stimulusId: policy.needs[needId].stimulusId,
          familyId: offer.familyId,
          occurrence: {
            id: occurrenceId,
            candidate: { identity: { ...offer.candidate.identity }, configuration: { ...offer.candidate.configuration } },
            combinationRef: offer.combinationRef,
            alsoSatisfies: [],
          },
          contributions: offer.contributions.map((entry) => ({
            ...entry,
          })),
          sets: Array.from({ length: offer.sets }, (_, index) => ({
            id: JSON.stringify([occurrenceId, index + 1]),
            workSeconds: offer.workSeconds,
          })),
        };

        const previous = placed.get(window.day) ?? [];

        const trial = [...previous, { offer, exercise }];

        const report = validateSportPrescription(
          policy,
          draftFor(policy, [materialize(window, trial, input)]),
        );

        if (!report.structurallyValid) {
          for (const { code } of report.issues) {
            rejectionCodes.add(code);
          }

          continue;
        }

        yield {
          day: window.day,
          previous,
          trial,
          used: offer.sets,
        };
      }
    }
  }

  // Complementary needs retain the existing greedy behaviour.
  function place(needId: string, remainingSets: number) {
    for (const option of placementOptions(needId, remainingSets, false)) {
      placed.set(option.day, option.trial);

      return { used: option.used };
    }

    return { used: 0 };
  }

  const requiredExposures = quantitative.rules
    .filter(({ needId }) => requiredIds.has(needId))
    .flatMap((rule) =>
      Array.from({ length: rule.exposures }, () => rule.needId),
    );

  type PlacementOption =
    ReturnType<typeof placementOptions> extends Generator<
      infer Option,
      unknown,
      unknown
    >
      ? Option
      : never;

  type SearchFrame = {
    options: ReturnType<typeof placementOptions>;
    selected?: PlacementOption;
  };

  const stack: SearchFrame[] = [];

  let depth = 0;

  while (depth < requiredExposures.length) {
    const needId = requiredExposures[depth];

    let frame = stack[depth];

    if (!frame) {
      frame = {
        options: placementOptions(needId, Infinity, true),
      };

      stack[depth] = frame;
    }

    // Undo the previous choice before trying another.
    if (frame.selected) {
      placed.set(frame.selected.day, frame.selected.previous);

      frame.selected = undefined;
    }

    const next = frame.options.next();

    if (searchLimitReached) {
      issues.push({
        code: "REQUIRED_SEARCH_LIMIT_REACHED",
        needId,
      });

      return {
        ...reject("UNCOMPOSABLE"),
        coverage: evaluation.coverage,
        notices,
      };
    }

    if (next.done) {
      stack.pop();

      if (depth === 0) {
        issues.push({
          code: "REQUIRED_PLACEMENT_SEARCH_EXHAUSTED",
          needId,
        });

        issues.push(...[...rejectionCodes].sort().map((code) => ({ code })));

        return {
          ...reject("UNCOMPOSABLE"),
          coverage: evaluation.coverage,
          notices,
        };
      }

      depth--;
      continue;
    }

    frame.selected = next.value;

    placed.set(next.value.day, next.value.trial);

    depth++;
  }

  // The profile prioritizes needs, never replaces the ranking within a need.
  const activeIds = new Set(activeNeeds.map(({ needId }) => needId));
  const preference = (needId: string) => {
    const first = orderedOffers.get(needId)?.[0];
    const match = policy.profile.emphasis.findIndex((region) =>
      first?.contributions.some(
        (entry) => entry.kind === "direct" && entry.region === region,
      ),
    );
    return match < 0 ? policy.profile.emphasis.length : match;
  };
  const optional = quantitative.rules.filter(
    ({ needId }) => activeIds.has(needId) && !requiredIds.has(needId),
  );
  optional.sort((a, b) => preference(a.needId) - preference(b.needId));
  let remaining = quantitative.complementarySetBudget;
  for (const rule of optional) {
    for (let count = 0; count < rule.exposures && remaining > 0; count++) {
      const { used } = place(rule.needId, remaining);
      if (!used) break;
      remaining -= used;
    }
  }

  const sessions = calendar.flatMap((window) => {
    const placements = placed.get(window.day) ?? [];
    return placements.length ? [materialize(window, placements, input)] : [];
  });
  const draft = draftFor(policy, sessions);
  const validation = validateSportPrescription(policy, draft);
  if (!validation.structurallyValid)
    return { ...reject("UNCOMPOSABLE"), validation };
  if (policy.schemaVersion === 2 && validation.completeness.status !== "COMPLETE") {
    return { ...boundary, status: "INCOMPLETE_DRAFT" as const, validation, notices };
  }
  const allocation = calendar.flatMap(({ day }) =>
    (placed.get(day) ?? []).map(({ offer, exercise }) => ({
      day,
      needId: offer.needId,
      occurrenceId: exercise.occurrence.id,
      candidateKey: selectionCandidateKey(offer.candidate),
      combinationRef: offer.combinationRef,
    })),
  );
  const missingEmphasis = policy.profile.emphasis.filter(
    (region) =>
      !validation.weeks[0].volume.some(
        (entry) => entry.region === region && entry.directSets > 0,
      ),
  );
  return {
    ...boundary,
    status: "SYNTHETIC_DRAFT" as const,
    hypothesisVersion: quantitative.hypothesisVersion,
    ratification: quantitative.ratification,
    validity: evaluation.validity,
    coverage: evaluation.coverage,
    draft,
    allocation,
    validation,
    notices,
    missingEmphasis,
    complementarySets: {
      used: quantitative.complementarySetBudget - remaining,
      unused: remaining,
    },
  };
}
