import assert from "node:assert/strict";
import test from "node:test";

import { prepareSportCandidates } from "../src/services/sport-candidate-preparation.domain.ts";
import { resolveSportPolicy } from "../src/services/sport-policy-resolution.domain.ts";
import { validatePrescriptionPolicy, validateSportPrescription } from "../src/services/sport-prescription-validation.domain.ts";
import { matrix, registry } from "./fixtures/catalog-v2-documentary.fixture.js";

const request = {
  objective: "cuerpo_griego", level: "intermediate", phase: "habitual", sessions: 4, minutes: 90, profile: { kind: "neutral" },
};
const benchId = "bench-press-barbell-flat";
const benchIdentity = "kinetic:d586b5aa-c2f4-4cb5-8038-d10b03c3b763";

function resolved(overrides = {}) {
  const result = resolveSportPolicy({ ...request, ...overrides }, matrix);
  assert.equal(result.status, "POLICY_RESOLVED");
  return result;
}

function contextFor(policy) {
  const snapshot = {
    snapshotRef: "synthetic:snapshot",
    scope: { contextRef: "synthetic:gym", objectiveId: policy.prescription.objective, levelId: policy.documentaryNeeds.level },
    policy: { ...policy.prescription.key },
    equipmentRevision: "equipment:1", evidenceRevision: "evidence:1", exclusionsRevision: "exclusions:1",
    catalogRevision: "catalog:1", configurationsRevision: "configurations:1",
  };
  return {
    validity: { snapshot, evaluatedAt: 10, validUntil: 100 },
    current: structuredClone(snapshot),
    at: 20,
    facts: {
      snapshotRef: snapshot.snapshotRef,
      scope: "SYNTHETIC_ONLY",
      identityVersions: Object.fromEntries(registry.proposals.map(({ identityId }) => [identityId, "identity:1"])),
      equipment: [...new Set(registry.proposals.flatMap(({ equipment }) => equipment))],
      excludedIdentityIds: [],
      evidence: [],
    },
  };
}

function evidenceFor(policy, context, needId, configurationId, dose) {
  const slot = policy.slots.find(({ id }) => id === needId);
  const proposal = registry.proposals.find(({ configuration }) => configuration.id === configurationId);
  const candidate = {
    identity: { id: proposal.identityId, version: context.facts.identityVersions[proposal.identityId] },
    configuration: { ...proposal.configuration },
  };
  const scope = {
    ...context.validity.snapshot.scope, policy: { ...policy.prescription.key }, needId, stimulusId: slot.stimulusId,
  };
  const eligibilityScope = { ...scope, ...candidate };
  return {
    candidate, scope, family: { id: `synthetic:${configurationId}`, evidenceRef: "family:synthetic" },
    approval: { scope: eligibilityScope, status: "approved" },
    evidence: proposal.requiredVerification.map((source) => ({
      source, requirementId: source, scope: eligibilityScope, ref: `synthetic:${source}`, outcome: "confirmed",
    })),
    priority: { role: "GENERAL", adequacy: "SUITABLE", evidenceRef: "synthetic:adequacy" },
    doses: dose ? [{ ...dose, hypothesisVersion: policy.quantitativeVersion }] : [],
  };
}

const resistanceDose = {
  method: "force", combinationRef: "synthetic:dose", sets: 2, workSeconds: 30, pauseSeconds: 150, transitionSeconds: 40,
  dose: {
    method: "resistance", repetitions: { min: 8, max: 8 }, load: { unit: "kg", basis: "external_total", value: 20 },
    targetRpe: { scale: "rir_rpe", value: 7 },
  },
};
const technicalDose = {
  method: "functional", combinationRef: "synthetic:technical", sets: 2, workSeconds: 30, pauseSeconds: 90, transitionSeconds: 40,
  dose: { method: "technical", discipline: "resistance" },
};

test("C3122-01: las 288 configuraciones resuelven contratos válidos en ambas fases sin candidatos ni autorización", () => {
  let count = 0;
  let phases = 0;
  for (const objective of ["strength", "hypertrophy", "cuerpo_griego"]) {
    for (const level of ["beginner", "intermediate", "expert"]) {
      for (const sessions of [3, 4, 5, 6]) {
        for (const minutes of [60, 90]) {
          for (const kind of ["male", "female", "neutral", "custom"]) {
            const profile = kind === "custom" ? { kind, emphasis: ["quadriceps", "chest"] } : { kind };
            for (const phase of ["entry", "habitual"]) {
              const policy = resolved({ objective, level, phase, sessions, minutes, profile });
              assert.deepEqual(validatePrescriptionPolicy(policy.prescription), []);
              assert.equal(policy.prescription.levels.resistance, level);
              assert.equal(policy.phase, phase);
              assert.equal(policy.personalization.productProfile, kind);
              const criteria = policy.prescription.completion.criteria;
              assert.equal(criteria.find(({ kind }) => kind === "sessions").count, sessions);
              assert.equal(criteria.find(({ kind }) => kind === "session_time").maxSeconds, minutes * 60);
              assert.ok(criteria.filter(({ kind }) => kind === "frequency").every(({ importance }) => importance === "preferred"));
              assert.equal(policy.operationallyAuthorized, false);
              assert.equal(policy.persistableAsPlan, false);
              phases++;
            }
            count++;
          }
        }
      }
    }
  }
  assert.equal(count, 288);
  assert.equal(phases, 576);
});

test("C3122-02: mínimos C3.7.2, estímulos de objetivo, bandas de nivel y fase no dependen del catálogo", () => {
  const expected = {
    strength: ["EMPUJE:strength", "TRACCION:strength", "RODILLA:strength", "BISAGRA:strength"],
    hypertrophy: ["EMPUJE:volume", "TRACCION:volume", "RODILLA:volume", "POSTERIOR:volume"],
    cuerpo_griego: ["EMPUJE:strength", "TRACCION:strength", "RODILLA:volume", "POSTERIOR:volume", "TRONCO:functional"],
  };
  for (const [objective, required] of Object.entries(expected)) {
    const policy = resolved({ objective });
    assert.deepEqual(policy.slots.filter(({ required }) => required).map(({ id }) => id), required);
    assert.ok(policy.slots.some(({ active, required }) => active && !required));
    assert.ok(policy.slots.some(({ active, kind }) => !active && kind === "contextual"));
    assert.equal(policy.regionalTargets.length, 13);
    assert.equal(policy.prescription.frequency.regions["hip-abductors"], "pending");
  }
  const bands = (level, phase) => resolved({ level, phase, objective: "strength" }).slots
    .find(({ id }) => id === "EMPUJE:strength").methods[0].band;
  assert.deepEqual(bands("beginner", "habitual").reps, [6, 10]);
  assert.deepEqual(bands("expert", "habitual").reps, [3, 6]);
  assert.deepEqual(bands("expert", "entry").reps, [5, 8]);
  assert.ok(!resolved({ level: "beginner" }).slots.find(({ id }) => id === "RODILLA:volume")
    .methods.some(({ method }) => method === "high_reps"));
});

test("C3122-03: perfiles editables, neutro explícito y misma base de mínimos", () => {
  const neutral = resolved();
  const male = resolved({ profile: { kind: "male" } });
  const female = resolved({ profile: { kind: "female" } });
  assert.deepEqual(neutral.prescription.profile, { kind: "custom", emphasis: [] });
  assert.equal(male.personalization.emphasis[0], "lateral-deltoid");
  assert.equal(female.personalization.emphasis[0], "glutes");
  assert.deepEqual(resolved({ profile: { kind: "female", emphasis: ["chest"] } }).personalization.emphasis, ["chest"]);
  for (const policy of [male, female]) {
    assert.deepEqual(policy.prescription.completion, neutral.prescription.completion);
    assert.deepEqual(policy.prescription.key, neutral.prescription.key);
    assert.deepEqual(policy.slots, neutral.slots);
    assert.equal(policy.personalization.strategy, "REDISTRIBUTE_FIRST");
    assert.equal(policy.personalization.automaticallyIncreaseSets, false);
  }
  for (const [overrides, reason] of [
    [{ profile: { kind: "neutral", emphasis: ["chest"] } }, "NEUTRAL_WITH_EMPHASIS"],
    [{ profile: { kind: "custom" } }, "CUSTOM_EMPHASIS_REQUIRED"],
    [{ profile: { kind: "male", emphasis: ["invented"] } }, "UNKNOWN_REGION"],
    [{ profile: { kind: "custom", emphasis: ["chest", "chest"] } }, "DUPLICATE_REGION"],
    [{ objective: "hybrid" }, "UNSUPPORTED_OBJECTIVE"],
    [{ sessions: 2 }, "INVALID_WEEK_BUDGET"],
    [{ sessions: 7 }, "INVALID_WEEK_BUDGET"],
    [{ sessions: 4.5 }, "INVALID_WEEK_BUDGET"],
    [{ sessions: "5" }, "INVALID_WEEK_BUDGET"],
    [{ requestedContextualNeeds: ["CARRERA_EXTERIOR"] }, "CONTEXTUAL_STIMULUS_NOT_SUPPORTED"],
    [{ requestedContextualNeeds: ["FAKE"] }, "DOCUMENTARY_POLICY_UNRESOLVED"],
  ]) {
    const result = resolveSportPolicy({ ...request, ...overrides }, matrix);
    assert.equal(result.reason, reason);
    assert.equal(result.operationallyAuthorized, false);
  }
});

test("C3122-12: variar entre tres y seis días solo cambia el número exacto de sesiones", () => {
  for (const level of ["beginner", "intermediate", "expert"]) {
    const overrides = { level, sessions: 3, profile: { kind: "custom", emphasis: ["chest", "glutes"] } };
    const original = structuredClone(overrides);
    const baseline = resolved(overrides);
    for (const sessions of [3, 4, 5, 6]) {
      const expected = structuredClone(baseline);
      expected.prescription.completion.criteria.find(({ kind }) => kind === "sessions").count = sessions;
      const variant = { ...overrides, sessions };
      assert.deepEqual(resolved(variant), expected);
      assert.deepEqual(resolved(variant), expected);
    }
    assert.deepEqual(overrides, original);
  }
});

test("C3122-13: cinco y seis sesiones conservan las exclusiones y la frontera no operativa", () => {
  for (const sessions of [5, 6]) {
    const policy = resolved({ sessions });
    const context = contextFor(policy);
    context.facts.evidence.push(evidenceFor(policy, context, "EMPUJE:strength", benchId, resistanceDose));
    const before = prepareSportCandidates(policy, registry, context);
    assert.ok(before.options.some(({ candidate }) => candidate.identity.id === benchIdentity));
    context.facts.excludedIdentityIds.push(benchIdentity);
    const result = prepareSportCandidates(policy, registry, context);
    assert.ok(result.planning.assessments.some(({ identity, eligible, reasons }) => identity.id === benchIdentity
      && !eligible && reasons.some(({ code }) => code === "PREVENTIVE_EXCLUSION")));
    assert.ok(result.options.every(({ candidate }) => candidate.identity.id !== benchIdentity));
    assert.equal(result.operationallyAuthorized, false);
    assert.equal(result.persistableAsPlan, false);
  }
});

test("C3122-04: orden equivalente de contextuales y hechos no cambia la resolución ni muta entradas", () => {
  const a = resolved({ requestedContextualNeeds: ["BISAGRA", "GUIADO"] });
  const b = resolved({ requestedContextualNeeds: ["GUIADO", "BISAGRA", "GUIADO"] });
  assert.deepEqual(a, b);
  assert.ok(a.slots.some(({ id, required }) => id === "BISAGRA:strength" && required));
  const context = contextFor(a);
  context.facts.evidence.push(
    evidenceFor(a, context, "EMPUJE:strength", benchId, resistanceDose),
    evidenceFor(a, context, "BISAGRA:strength", "barbell-romanian-deadlift-bilateral", resistanceDose),
  );
  const copy = structuredClone(context);
  const before = structuredClone(a);
  const prepared = prepareSportCandidates(a, registry, context);
  assert.deepEqual(context, copy);
  assert.deepEqual(a, before);
  copy.facts.equipment.reverse();
  copy.facts.evidence.reverse();
  const reversedRegistry = { ...registry, proposals: [...registry.proposals].reverse() };
  assert.deepEqual(prepareSportCandidates(b, reversedRegistry, copy), prepared);
});

test("C3122-05: ausencia de material, evidencias, registro y contextos caducados presenta causas distintas", () => {
  const policy = resolved();
  const context = contextFor(policy);
  const unknown = prepareSportCandidates(policy, registry, context);
  assert.equal(unknown.status, "CANDIDATES_DIAGNOSTIC_ONLY");
  assert.ok(unknown.diagnostics.some(({ code }) => code === "CONTEXT_EVIDENCE_MISSING"));
  assert.equal(unknown.options.length, 0);
  assert.equal(unknown.planning.assessments.find(({ identity }) => identity.id === benchIdentity).eligible, false);
  context.facts.equipment = [];
  assert.ok(prepareSportCandidates(policy, registry, context).diagnostics.some(({ code }) => code === "EQUIPMENT_UNAVAILABLE"));
  delete context.facts.equipment;
  assert.ok(prepareSportCandidates(policy, registry, context).diagnostics.some(({ code }) => code === "EQUIPMENT_UNKNOWN"));
  const empty = prepareSportCandidates(policy, { ...registry, proposals: [] }, context);
  assert.ok(empty.diagnostics.some(({ code }) => code === "DOCUMENTARY_CANDIDATE_MISSING"));
  const staleContext = contextFor(policy);
  staleContext.current.configurationsRevision = "configurations:2";
  assert.equal(prepareSportCandidates(policy, registry, staleContext).planning.status, "STALE_SNAPSHOT");
  const wrongSnapshot = contextFor(policy);
  wrongSnapshot.facts.snapshotRef = "other";
  assert.equal(prepareSportCandidates(policy, registry, wrongSnapshot).diagnostics[0].code, "PREPARATION_CONTEXT_MISMATCH");
});

test("C3122-06: identidad, versión, configuración, estímulo, contexto y exclusión no permiten transferir evidencias", () => {
  const policy = resolved();
  for (const [mutate, code] of [
    [(entry) => { entry.candidate.identity.version = "wrong"; }, "NO_EXACT_ACTIVE_DOCUMENTARY_LINK"],
    [(entry) => { entry.candidate.configuration.version = "wrong"; }, "NO_EXACT_ACTIVE_DOCUMENTARY_LINK"],
    [(entry) => { entry.scope.stimulusId = "wrong"; }, "EVIDENCE_SCOPE_MISMATCH"],
    [(entry) => { entry.scope.contextRef = "wrong"; }, "EVIDENCE_SCOPE_MISMATCH"],
    [(entry) => { entry.scope.policy = { id: entry.scope.policy.id, version: "wrong" }; }, "EVIDENCE_SCOPE_MISMATCH"],
  ]) {
    const context = contextFor(policy);
    const entry = evidenceFor(policy, context, "EMPUJE:strength", benchId, resistanceDose);
    mutate(entry);
    context.facts.evidence.push(entry);
    const result = prepareSportCandidates(policy, registry, context);
    assert.ok(result.diagnostics.some((entry) => entry.code === code));
    assert.equal(result.options.length, 0);
  }
  const context = contextFor(policy);
  const entry = evidenceFor(policy, context, "EMPUJE:strength", benchId, resistanceDose);
  context.facts.evidence.push(entry);
  context.facts.excludedIdentityIds.push(benchIdentity);
  const excluded = prepareSportCandidates(policy, registry, context);
  assert.ok(excluded.planning.assessments.some(({ reasons }) => reasons.some(({ code }) => code === "PREVENTIVE_EXCLUSION")));
  assert.equal(excluded.options.length, 0);
  assert.equal(excluded.operationallyAuthorized, false);
  assert.equal(excluded.persistableAsPlan, false);
});

test("C3122-07: una autodeclaración o un hecho caducado no acreditan competencia ni adecuación", () => {
  const policy = resolved();
  const context = contextFor(policy);
  const entry = evidenceFor(policy, context, "EMPUJE:strength", benchId, resistanceDose);
  const competence = entry.evidence.find(({ requirementId }) => requirementId === "accredited_assessment");
  competence.source = "user_declaration";
  context.facts.evidence.push(entry);
  let result = prepareSportCandidates(policy, registry, context);
  assert.ok(result.planning.assessments.some(({ reasons }) => reasons.some(({ requirementId, cause }) =>
    requirementId === "accredited_assessment" && cause === "NO_ADMISSIBLE_EVIDENCE")));
  assert.equal(result.options.length, 0);
  competence.source = "accredited_assessment";
  competence.expiresAt = context.at;
  assert.equal(prepareSportCandidates(policy, registry, context).options.length, 0);
  competence.expiresAt++;
  delete entry.priority;
  result = prepareSportCandidates(policy, registry, context);
  const selection = result.planning.needs.find(({ needId }) => needId === "EMPUJE:strength").selection;
  assert.equal(selection.eligibleCandidates.length, 1);
  assert.equal(selection.status, "PRIORITY_INCOMPLETE");
  assert.equal(result.options.length, 0);
});

test("C3122-08: el método, versión y tupla completa se criban sin calcular dosis sustitutas", () => {
  const policy = resolved();
  const context = contextFor(policy);
  const entry = evidenceFor(policy, context, "EMPUJE:strength", benchId, resistanceDose);
  const original = entry.doses[0];
  entry.doses.push(
    { ...original, combinationRef: "wrong-method", method: "functional" },
    { ...original, combinationRef: "wrong-version", hypothesisVersion: "old" },
    { ...original, combinationRef: "outside-band", sets: 20 },
    { ...original, combinationRef: "inverted", dose: { ...original.dose, repetitions: { min: 8, max: 4 } } },
    { ...original, combinationRef: "ambiguous" }, { ...original, combinationRef: "ambiguous" },
  );
  context.facts.evidence.push(entry);
  const result = prepareSportCandidates(policy, registry, context);
  assert.deepEqual(result.options[0].relations[0].offers, [original]);
  assert.equal(result.diagnostics.filter(({ code }) => code === "DOSE_METHOD_OR_VERSION_UNSUPPORTED").length, 2);
  assert.equal(result.diagnostics.filter(({ code }) => code === "INVALID_EXPERIMENTAL_DOSE").length, 2);
  assert.ok(result.diagnostics.some(({ code }) => code === "AMBIGUOUS_EXPERIMENTAL_DOSE"));
});

test("C3122-09: una opción retiene dos relaciones acreditadas por separado sin duplicar la serie", () => {
  const policy = resolved();
  const context = contextFor(policy);
  const force = evidenceFor(policy, context, "EMPUJE:strength", benchId, resistanceDose);
  const volume = evidenceFor(policy, context, "EMPUJE:volume", benchId, { ...resistanceDose, method: "volume" });
  context.facts.evidence.push(force);
  assert.equal(prepareSportCandidates(policy, registry, context).options[0].relations.length, 1);
  context.facts.evidence.push(volume);
  const result = prepareSportCandidates(policy, registry, context);
  assert.equal(result.options.length, 1);
  const option = result.options[0];
  assert.deepEqual(option.candidate, force.candidate);
  assert.deepEqual(option.regionalProposals.map(({ region }) => region), ["chest"]);
  assert.deepEqual(option.relations.map(({ needId }) => needId), ["EMPUJE:strength", "EMPUJE:volume"]);
  assert.ok(option.relations.every(({ offers, eligibilityEvidenceRefs }) => offers.length === 1 && eligibilityEvidenceRefs.length === 4));
  const [main, additional] = option.relations.map(({ needId, stimulusId }) => ({ needId, stimulusId }));
  const draft = { schemaVersion: 2, policy: policy.prescription.key, weeks: [{ week: 1, sessions: [{
    day: 1, preparationSeconds: 60, reserveSeconds: 60, maxSeconds: 5400, blocks: [{
      method: "straight", betweenRoundsSeconds: 150, transitionAfterSeconds: 40,
      exercise: { ...resistanceDose.dose, ...main, familyId: option.familyId,
        occurrence: { id: "one", candidate: option.candidate, alsoSatisfies: [additional], combinationRef: resistanceDose.combinationRef },
        contributions: [{ kind: "direct", region: "chest" }],
        sets: [{ id: "s1", workSeconds: 30 }, { id: "s2", workSeconds: 30 }],
      },
    }],
  }] }] };
  const validation = validateSportPrescription(policy.prescription, draft);
  assert.equal(validation.structurallyValid, true);
  assert.equal(validation.weeks[0].budgets[0].physicalSets, 2);
  assert.equal(validation.completeness.status, "INCOMPLETE");
  for (const { needId } of [main, additional]) {
    assert.equal(validation.completeness.weeks[0].criteria.find(({ id }) => id === `need:${needId}`).status, "SATISFIED");
  }
  assert.equal(validation.operationallyAuthorized, false);
  assert.equal(validation.persistableAsPlan, false);
});

test("C3122-10: preparar todas las ofertas requeridas no genera ni acredita una semana", () => {
  const policy = resolved();
  const context = contextFor(policy);
  const supportingFacts = [
    ["EMPUJE:strength", benchId, resistanceDose],
    ["TRACCION:strength", "seated-row-low-cable", resistanceDose],
    ["RODILLA:volume", "leg-press-machine", { ...resistanceDose, method: "volume" }],
    ["POSTERIOR:volume", "hip-thrust-barbell-bench", { ...resistanceDose, method: "volume" }],
    ["TRONCO:functional", "cable-pallof-press", technicalDose],
  ];
  context.facts.evidence = supportingFacts.map(([need, configuration, dose]) => evidenceFor(policy, context, need, configuration, dose));
  const result = prepareSportCandidates(policy, registry, context);
  assert.equal(result.status, "CANDIDATES_PREPARED");
  assert.equal(result.planning.coverage.status, "STRUCTURALLY_SUFFICIENT");
  assert.equal(result.planning.feasibility.status, "FEASIBILITY_PENDING");
  assert.equal(result.options.length, 5);
  assert.equal(result.draft, undefined);
  assert.equal(result.operationallyAuthorized, false);
  assert.equal(result.persistableAsPlan, false);
});

test("C3122-11: metadatos de familia conflictivos o hechos duplicados no publican ofertas", () => {
  const policy = resolved();
  const context = contextFor(policy);
  const force = evidenceFor(policy, context, "EMPUJE:strength", benchId, resistanceDose);
  const volume = evidenceFor(policy, context, "EMPUJE:volume", benchId, { ...resistanceDose, method: "volume" });
  volume.family.id = "synthetic:conflicting-family";
  context.facts.evidence.push(force, volume);
  const conflict = prepareSportCandidates(policy, registry, context);
  assert.equal(conflict.options[0].familyId, undefined);
  assert.ok(conflict.options[0].relations.every(({ offers }) => offers.length === 0));
  assert.ok(conflict.diagnostics.some(({ code }) => code === "CONFLICTING_FAMILY"));
  context.facts.evidence.push(structuredClone(force));
  assert.equal(prepareSportCandidates(policy, registry, context).diagnostics[0].code, "DUPLICATE_CONTEXT_EVIDENCE");

  const invalidRegistry = structuredClone(registry);
  invalidRegistry.proposals.find(({ configuration }) => configuration.id === benchId).configuration.version = "wrong";
  assert.equal(prepareSportCandidates(policy, invalidRegistry, context).diagnostics[0].code, "DOCUMENTARY_REGISTRY_INCOHERENT");
});
