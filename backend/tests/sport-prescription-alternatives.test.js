import assert from "node:assert/strict";
import test from "node:test";

import { preparePrescriptionAlternatives } from "../src/services/sport-prescription-alternatives.domain.ts";
import { prepareSportCandidates } from "../src/services/sport-candidate-preparation.domain.ts";
import { registry } from "./fixtures/catalog-v2-documentary.fixture.js";
import { contextFor, evidenceFor, resolved } from "./fixtures/sport-policy-context.fixture.js";

const bench = "bench-press-barbell-flat";
const volume = "EMPUJE:volume";
const strength = "EMPUJE:strength";
const makeOffer = (sets, combinationRef = `fixture:${sets}`) => ({
  method: "volume", combinationRef, sets, workSeconds: 30, pauseSeconds: 150, transitionSeconds: 35,
  relativePercent: 70,
  dose: {
    method: "resistance", repetitions: { min: 8, max: 8 },
    load: { unit: "kg", basis: "external_total", value: 30 }, targetRpe: { scale: "rir_rpe", value: 7 },
  },
});

test("F.3.1: conserva las tres tuplas exactas y su evidencia, sin convertirlas en dosis reales", () => {
  const policy = resolved();
  const context = contextFor(policy);
  const source = [4, 2, 3].map((sets) => evidenceFor(policy, context, volume, bench, makeOffer(sets)).doses[0]);
  const entry = evidenceFor(policy, context, volume, bench);
  entry.doses = source;
  context.facts.evidence.push(entry);
  const result = preparePrescriptionAlternatives(policy, registry, context);
  assert.equal(result.status, "SYNTHETIC_ALTERNATIVES");
  assert.equal(result.operationallyAuthorized || result.persistableAsPlan, false);
  assert.deepEqual(result.alternatives.map(({ offer }) => offer), [source[1], source[2], source[0]]);
  assert.ok(result.pending.some(({ needId, importance }) => needId === strength && importance === "required"));
  for (const alternative of result.alternatives) {
    const { trace } = alternative;
    assert.equal(alternative.doseOrigin, "SYNTHETIC");
    assert.equal(alternative.eligibility, "ACCREDITED_IN_SYNTHETIC_CONTEXT");
    assert.equal(alternative.realDoseAccreditation, "PENDING");
    assert.deepEqual(alternative.candidate, entry.candidate);
    assert.deepEqual(alternative.family, entry.family);
    assert.equal(trace.rationale.version, "f2-synthetic-budget-v1");
    assert.ok(trace.rationale.directEvidence.some(({ pmid }) => pmid === 41843416));
    assert.ok(trace.eligibilityEvidenceRefs.length);
  }
  assert.equal(result.draft, undefined);
  assert.equal(result.inventory, undefined);
});

test("F.3.1: el orden de entrada no afecta el resultado ni se fusionan dos papeles con la misma referencia", () => {
  const policy = resolved();
  const context = contextFor(policy);
  const exact = makeOffer(2);
  context.facts.evidence.push(
    evidenceFor(policy, context, volume, bench, exact),
    evidenceFor(policy, context, strength, bench, { ...exact, method: "force" }),
  );
  const snapshot = structuredClone(context);
  const before = preparePrescriptionAlternatives(policy, registry, context);
  assert.deepEqual(context, snapshot);
  snapshot.facts.evidence.reverse();
  const after = preparePrescriptionAlternatives(policy, { ...registry, proposals: [...registry.proposals].reverse() }, snapshot);
  assert.deepEqual(before, after);
  assert.deepEqual(before.alternatives.map(({ role }) => role), ["strength", "volume"]);
  assert.equal(new Set(before.alternatives.map(({ id }) => id)).size, 2);
});

test("F.3.1: ofertas inválidas, ambiguas y carga ausente quedan pendientes con los diagnósticos existentes", () => {
  const policy = resolved();
  const context = contextFor(policy);
  const entry = evidenceFor(policy, context, volume, bench);
  const valid = evidenceFor(policy, context, volume, bench, makeOffer(2)).doses[0];
  const invalid = { ...valid, combinationRef: "missing-load", dose: { ...valid.dose } };
  // An absent load cannot be filled from the band.
  delete invalid.dose.load;
  entry.doses = [invalid, { ...valid, combinationRef: "outside-band", sets: 5 }, valid, structuredClone(valid)];
  context.facts.evidence.push(entry);
  const result = preparePrescriptionAlternatives(policy, registry, context);
  assert.equal(result.status, "PENDING");
  assert.deepEqual(result.alternatives, []);
  assert.ok(result.pending.some(({ needId }) => needId === volume));
  assert.deepEqual(result.diagnostics, prepareSportCandidates(policy, registry, context).diagnostics);
  assert.ok(result.diagnostics.some(({ code }) => code === "AMBIGUOUS_EXPERIMENTAL_DOSE"));
  assert.ok(result.diagnostics.some(({ code }) => code === "INVALID_EXPERIMENTAL_DOSE"));
});

test("F.3.1: veto, caducidad y ausencia de oferta no se convierten en alternativas", () => {
  const policy = resolved();
  const context = contextFor(policy);
  const entry = evidenceFor(policy, context, volume, bench, makeOffer(2));
  context.facts.evidence.push(entry);
  context.facts.excludedIdentityIds.push(entry.candidate.identity.id);
  assert.deepEqual(preparePrescriptionAlternatives(policy, registry, context).alternatives, []);
  context.facts.excludedIdentityIds.pop();
  context.current.evidenceRevision = "other";
  assert.equal(preparePrescriptionAlternatives(policy, registry, context).status, "NOT_PREPARED");
  context.current.evidenceRevision = context.validity.snapshot.evidenceRevision;
  entry.doses = [];
  const result = preparePrescriptionAlternatives(policy, registry, context);
  assert.deepEqual(result.alternatives, []);
  assert.ok(result.diagnostics.some(({ code, needId }) => code === "EXPERIMENTAL_DOSE_MISSING" && needId === volume));
});
