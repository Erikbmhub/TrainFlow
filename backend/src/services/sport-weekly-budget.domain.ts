import { sportBudgetEvidence, type SportBudgetEvidenceId } from "./sport-budget-evidence.ts";
import type { ResolvedSportPolicy } from "./sport-policy-resolution.domain.ts";
import type { PrescriptionDraft } from "./sport-prescription.types.ts";
import { validateSportPrescription } from "./sport-prescription-validation.domain.ts";
import { quantitativeHypotheses, resolveQuantitativeBands } from "./sport-quantitative-bands.ts";
import { weeklyGroupFrequencyCriteria, weeklyGroupFrequencyVersion } from "./sport-weekly-coverage.ts";

type Objective = ResolvedSportPolicy["documentaryNeeds"]["objective"];
type Role = ResolvedSportPolicy["slots"][number]["role"];

const version = "f2-synthetic-budget-v1";
const boundary = { scope: "SYNTHETIC_ONLY", operationallyAuthorized: false, persistableAsPlan: false } as const;
// Numerical fixtures, not a population-to-individual conversion. Trunk is budgeted as technical work.
const referenceResistanceSets = {
  strength: { strength: [3, 3, 3, 3, 2, 2, 2, 2], volume: [2, 2, 2, 2, 2] },
  hypertrophy: { strength: [], volume: [4, 4, 4, 4, 4, 4, 4, 4, 3, 3, 3, 3, 3, 3] },
  cuerpo_griego: { strength: [3, 3, 3, 3], volume: [3, 3, 3, 3, 3, 3, 2, 2, 2, 2, 2] },
} as const satisfies Record<Objective, Record<"strength" | "volume", readonly number[]>>;

const strengthPriorityRegions = new Set(["chest", "lats", "upper-back", "quadriceps", "hamstrings", "glutes"]);
const baseEvidence = ["acsm", "pelland"] as const;

function rationale(evidenceIds: readonly SportBudgetEvidenceId[], interpretation: string, syntheticAssumption: string) {
  return {
    version,
    validation: "PROVISIONAL_NOT_OPERATIONALLY_VALIDATED" as const,
    directEvidence: evidenceIds.map((id) => ({ id, ...sportBudgetEvidence[id] })),
    interpretation,
    syntheticAssumption,
  };
}

// Preferred dose, not minimum or prescription. Unlisted regions retain their F.2 preference.
const experimentalDirectTargets = new Map([
  ["chest", 7], ["lats", 7], ["upper-back", 7], ["quadriceps", 6], ["glutes", 6],
]);

/**
 * Resolves constraints/preferences only. It never interprets the calendar,
 * certifies an offer, or creates work to reach a target.
 */
export function resolveWeeklySportBudget(policy: ResolvedSportPolicy) {
  const { phase, documentaryNeeds: { objective, level }, personalization } = policy;
  const expanded = policy.weeklyVolumePolicy === "g1.2";
  const emphasis = [...personalization.emphasis];
  const weeklyDirect = quantitativeHypotheses.weeklyDirectSets[objective];
  const baseDirect = weeklyDirect[phase === "entry" ? "entry" : level];
  const greek = quantitativeHypotheses.weeklyDirectSets.cuerpo_griego;
  const emphasizedDirect = objective === "cuerpo_griego" && phase === "habitual"
    ? (level === "expert" ? greek.expertEmphasis : level === "intermediate" ? greek.intermediateEmphasis : baseDirect)
    : baseDirect;

  const ceilingFor = (role: "strength" | "volume") => {
    const straightMethod = role === "strength" ? "force" : "volume";
    const straight = resolveQuantitativeBands(objective, level, phase, role).find(({ method }) => method === straightMethod);
    if (!straight) throw new Error("BUDGET_BAND_MISSING");
    return referenceResistanceSets[objective][role].reduce(
      (total: number, sets) => total + Math.min(sets, straight.band.sets[1]), 0,
    );
  };
  const referenceStrength = ceilingFor("strength");
  const referenceVolume = ceilingFor("volume");
  // Up to 4 extra force sets on compound anchors, 8 shoulder sets and 10 extra compound volume sets.
  const strength = referenceStrength + (expanded ? 4 : 0);
  const volume = referenceVolume + (expanded ? 18 : 0);
  const activeSlots = policy.slots.filter(({ active }) => active);
  const technical = activeSlots.filter(({ role }) => role === "functional").reduce(
    (total, { methods }) => total + 2 * Math.max(...methods.map(({ band }) => band.sets[1])), 0,
  );
  const directCredits = policy.regionalTargets.filter(({ channel }) => channel === "muscular").map(({ region }) => {
    const emphasisIndex = emphasis.indexOf(region);
    const [base, max] = emphasisIndex >= 0 ? emphasizedDirect : baseDirect;
    const target = expanded ? experimentalDirectTargets.get(region) ?? base : base;
    const range = [Math.min(max, Math.max(base, target)), max];
    return {
      region,
      priority: emphasisIndex >= 0 ? emphasisIndex + 1 : null,
      preferred: objective !== "strength" || strengthPriorityRegions.has(region) || emphasisIndex >= 0 ? [...range] : null,
      maxDirect: range[1],
    };
  });
  const patterns = activeSlots.map(({ id, needId, role, required, stimulusId, methods }) => ({
    id, pattern: needId, stimulusId, role,
    importance: required ? "required" as const : "preferred" as const,
    purpose: required ? "PROTECT_REQUIRED" as const
      : activeSlots.some((slot) => slot.needId === needId && slot.required && slot.role !== role)
        ? "COMPLEMENT_PRIMARY" as const : "SUPPORT_IF_USEFUL" as const,
    methods: methods.map(({ method, band, condition, sourceRefs }) => ({
      method, band: structuredClone(band), condition,
      rationale: rationale(
        role === "functional" ? sourceRefs : [...new Set([...sourceRefs, "rests", "rir"] as const)],
        role === "functional" ? "Control de baja demanda; cortar si se pierde calidad, no buscar fatiga."
          : role === "strength" ? "Priorizar fuerza específica con carga comparable y pausas que preserven calidad."
            : "Acumular trabajo útil con esfuerzo calibrado; el rango alto solo si encaja en el método y la tarea.",
        "Bandas C3.8.3 de cribado para el contexto indicado. No combinar extremos ni derivar una carga a partir de una banda.",
      ),
    })),
  }));
  return {
    ...boundary, version: expanded ? "f2-synthetic-budget-g1.2" : version, status: "BUDGET_RESOLVED" as const,
    objective, level, phase, emphasis, profile: personalization.productProfile,
    sourcePolicy: { ...policy.prescription.key }, quantitativeVersion: policy.quantitativeVersion,
    minima: {
      requiredPatternIds: patterns.filter(({ importance }) => importance === "required").map(({ id }) => id),
      groupFrequencyVersion: weeklyGroupFrequencyVersion,
      groupFrequency: weeklyGroupFrequencyCriteria(),
    },
    ceilings: { resistanceSets: strength + volume, primaryRoleSets: { strength, volume }, technicalUnits: technical },
    ...(expanded && { exploration: {
      reference: "G.1.2", resistanceSets: [referenceStrength + referenceVolume, strength + volume],
      strength: [referenceStrength, strength], volume: [referenceVolume, volume], lowerBounds: "REFERENCE_ONLY" as const,
      priorityGaps: ["anterior-deltoid", "lateral-deltoid", "posterior-deltoid"] as const,
    } }),
    directCredits, patterns,
    accounting: { resistance: "ONCE_PER_SET_PRIMARY_ROLE", technical: "SEPARATE_UNITS",
      direct: "PER_REGION", secondary: "SEPARATE_NO_EQUIVALENCE" } as const,
    redistribution: {
      preserve: ["REQUIRED_PATTERNS", "GROUP_FREQUENCY", "WEEKLY_TOTALS_BY_PRIMARY_ROLE",
        "ADMISSIBLE_DOSE_AND_PAUSES", "RECOVERY"] as const,
      priorities: ["REQUIRED_COVERAGE", "ORDERED_EMPHASIS", "PREFERRED_STIMULI_AND_DIRECT_CREDITS"] as const,
      extraTime: "TRY_USEFUL_REALLOCATION_OR_KEEP_SLACK" as const,
      schedule: "ASSIGN_A1_TO_AN_WITH_EXISTING_TIME_AND_RECOVERY_VALIDATION" as const,
    },
    doseDecision: {
      selectionUnit: "EXACT_ADMISSIBLE_COMBINATION" as const,
      seriesPreference: phase === "entry" ? "PREFER_FEWER_SETS_FOR_EQUIVALENT_REQUIRED_COVERAGE" as const
        : "INCREASE_ONLY_TO_CLOSE_AN_ACCREDITED_DEFICIT" as const,
      secondStimulus: "PREFERRED_WHEN_ACTIVE_AND_COMPLEMENTARY_WITHIN_CEILINGS" as const,
      tieBreak: ["COMPARABLE_CONTINUITY", "STABLE_KEYS"] as const,
      trace: ["PATTERN_AND_METHOD", "COMBINATION_REF", "VOLUME_DEFICIT_ADDRESSED",
        "REQUIRED_EVIDENCE_REFS", "POLICY_AND_BAND_VERSIONS"] as const,
    },
    requiredEvidence: [
      "ELIGIBLE_EXACT_OFFER_AND_COMPLETE_COMBINATION", "ATTRIBUTION_BY_EXACT_CONFIGURATION_AND_ROLE",
      "COMPARABLE_LOAD_IF_RELATIVE_INTENSITY_IS_USED", "CALIBRATED_TARGET_EFFORT_IF_USED",
      "TECHNIQUE_TOLERANCE_AND_RECOVERY_BEFORE_INTENSIFICATION",
    ] as const,
    rationale: { ...rationale(
      baseEvidence,
      "Separar dosis, frecuencia y créditos. Proteger tareas específicas de fuerza, volumen útil o mezcla con función según el objetivo; redistribuir el énfasis sin aumentar el total.",
      expanded
        ? "G.1.2: explorar 40–62 series, con 8 adicionales para dos exposiciones directas en cada región deltoidea ausente y margen de hasta 4 de fuerza y 10 de volumen para no desplazar estímulos compuestos. Preferir 7 en pecho, dorsales y espalda alta (3+4), y 6 en cuádriceps y glúteos (2+4). Son hipótesis de producto, no mínimos, dosis óptimas ni techos de seguridad."
        : "C3.8.3: techos físicos de F/H/GM, sin su tronco resistido; cada cantidad de referencia se limita al máximo de su banda recta por nivel y fase. Trabajo técnico: margen de dos tareas por patrón funcional activo, con la banda de su fase. Preferencias y techos directos regionales derivados de las bandas semanales C3.8.3, nunca metas simultáneas ni mínimos fisiológicos.",
    ), ...(expanded && { version: "f2-synthetic-budget-g1.2" }) },
  };
}

/** Evaluates only volume against the F.2 envelope, using the existing V2 ledger. */
export function evaluateWeeklySportBudget(policy: ResolvedSportPolicy, draft: PrescriptionDraft, weekNumber: number) {
  return evaluateValidatedWeeklySportBudget(policy, validateSportPrescription(policy.prescription, draft), weekNumber);
}

export function evaluateValidatedWeeklySportBudget(
  policy: ResolvedSportPolicy, validation: ReturnType<typeof validateSportPrescription>, weekNumber: number,
) {
  const week = validation.weeks.find(({ week }) => week === weekNumber);
  const reject = { status: "VOLUME_NOT_EVALUATED", ...boundary } as const;
  if (!validation.structurallyValid || !week?.occurrences || !week.workByMethod) return reject;
  const budget = resolveWeeklySportBudget(policy);
  const primaryRoleSets = { strength: 0, volume: 0 };
  const patterns = new Map(budget.patterns.map((pattern) => [pattern.id, pattern]));
  for (const { needs, method, setIds } of week.occurrences) {
    // The existing ledger stores the primary reference first; additional needs do not debit another role.
    const primary = patterns.get(needs[0]?.needId);
    if (!primary || needs.some(({ needId, stimulusId }) => patterns.get(needId)?.stimulusId !== stimulusId)
      || (primary.role === "functional" ? method !== "technical" : method !== "resistance")) return reject;
    if (primary.role !== "functional") primaryRoleSets[primary.role] += setIds.length;
  }
  return evaluateBudgetVolume(budget, primaryRoleSets, week.workByMethod.technical, week.volume);
}

export type RegionalBudgetCredit = Readonly<{
  region: string; directSets: number; indirectSets: number; functionalSets?: number;
}>;

/** Shared numerical envelope, independent of validation and placement. */
export function evaluateBudgetVolume(
  budget: ReturnType<typeof resolveWeeklySportBudget>,
  primaryRoleSets: Readonly<{ strength: number; volume: number }>,
  technicalUnits: number,
  credits: readonly RegionalBudgetCredit[],
) {
  const resistanceSets = primaryRoleSets.strength + primaryRoleSets.volume;
  const regional = new Map(credits.map((credit) => [credit.region, credit]));
  const violations = [
    { dimension: "strength", actual: primaryRoleSets.strength, max: budget.ceilings.primaryRoleSets.strength },
    { dimension: "volume", actual: primaryRoleSets.volume, max: budget.ceilings.primaryRoleSets.volume },
    { dimension: "resistance", actual: resistanceSets, max: budget.ceilings.resistanceSets },
    { dimension: "technical", actual: technicalUnits, max: budget.ceilings.technicalUnits },
    ...budget.directCredits.map(({ region, maxDirect }) => ({
      dimension: `direct:${region}`, actual: regional.get(region)?.directSets ?? 0, max: maxDirect,
    })),
  ].filter(({ actual, max }) => actual > max);
  return {
    ...boundary, status: violations.length ? "VOLUME_CEILING_EXCEEDED" as const : "WITHIN_VOLUME_CEILINGS" as const,
    resistanceSets, primaryRoleSets, technicalUnits, violations,
    credits: credits.map(({ region, directSets, indirectSets, functionalSets }) => ({
      region, directSets, indirectSets, functionalSets,
    })),
    preferences: budget.directCredits.flatMap(({ region, preferred, priority }) => preferred ? [{
      region, priority, shortfall: Math.max(0, preferred[0] - (regional.get(region)?.directSets ?? 0)),
    }] : []),
  };
}
