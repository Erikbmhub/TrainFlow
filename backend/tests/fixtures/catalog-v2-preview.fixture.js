import { readFileSync } from "node:fs";

import {
  documentaryConfigurationDefinitions as definitions,
} from "../../src/data/catalog-v2/configuration-definitions.ts";

import {
  regionalAuditIds,
  regionalReviewDefinitions,
} from "../../src/data/catalog-v2/regional-review-definitions.ts";

import {
  buildObjectivePolicyReview,
} from "../../src/services/sport-objective-policy-review.domain.ts";

import {
  resolveRegionalEmphasis,
} from "../../src/services/sport-regional-emphasis.domain.ts";

import {
  quantitativeHypotheses,
} from "../../src/services/sport-quantitative-bands.ts";

import {
  composeSyntheticMicrocycle,
} from "../../src/services/sport-microcycle-composition.domain.ts";

const matrix = JSON.parse(
  readFileSync(
    new URL(
      "../../../docs/catalogo-v2/matriz-cobertura-y-aceptacion-c3.7.2.json",
      import.meta.url
    ),
    "utf8"
  )
);

const versionOf = (definition) =>
  definition.configurationVersion ?? "c3.9.3-draft-1";

// Proyeccion de prueba. No sustituye el registro documental real.
const registry = {
  proposals: definitions.map((definition) => ({
    identityId: `kinetic:${definition.externalId}`,
    configuration: {
      id: definition.configurationId,
      version: versionOf(definition),
    },
    priority: null,
    operationallyAuthorized: false,
  })),
};

const defaultEquipment = [
  ...new Set(definitions.flatMap((item) => item.equipment)),
];

// Hipotesis exclusivamente experimentales.
// No constituyen prioridades deportivas universales.
const fixturePreferred = [
  "bench-press-barbell-flat",
  "leg-press-machine",
];

function fixtureLoad(definition) {
  const equipment = definition.equipment;

  if (equipment.includes("bodyweight")) {
    return { unit: "bodyweight" };
  }

  return {
    unit: "kg",
    value: 1,
    basis:
      equipment.includes("dumbbell") ||
      equipment.includes("kettlebell")
        ? "per_implement"
        : equipment.includes("cables") ||
          equipment.some((item) => item.includes("machine"))
          ? "machine_reading"
          : "external_total",
  };
}

function fixtureDose(role, definition) {
  if (role === "functional") {
    return {
      method: "functional",
      sets: 2,
      workSeconds: 30,
      pauseSeconds: 90,
      dose: {
        method: "technical",
        discipline: "resistance",
      },
    };
  }

  const force = role === "strength";

  return {
    method: force ? "force" : "volume",
    sets: force ? 3 : 2,
    workSeconds: force ? 25 : 40,
    pauseSeconds: force ? 180 : 90,
    dose: {
      method: "resistance",
      repetitions: force
        ? { min: 4, max: 6 }
        : { min: 8, max: 12 },
      load: fixtureLoad(definition),
      targetRpe: {
        scale: "rir_rpe",
        value: 7,
      },
    },
  };
}

export function buildCatalogPreviewFixture({
  objective = "cuerpo_griego",
  kind = "male",
  emphasis,
  equipment = defaultEquipment,
  excludedIdentityIds = [],
  preferredConfigurations = fixturePreferred,
  calendarDays = [1, 2, 4, 6],
  minutes = 90,
  complementarySetBudget = 8,
} = {}) {
  const resolved = resolveRegionalEmphasis({
    kind,
    emphasis,
  });

  if (resolved.status !== "RESOLVED") {
    throw new Error(resolved.reason);
  }

  const review = buildObjectivePolicyReview({
    objective,
    level: "intermediate",
    matrix,
    registry,
    requestedContextualNeeds:
      objective === "strength" ? [] : ["BISAGRA"],
  });

  if (review.status !== "DOCUMENTARY_REVIEW") {
    throw new Error("UNSUPPORTED_PREVIEW_OBJECTIVE");
  }

  const policyKey = {
    id: `fixture:catalog-v2:${objective}`,
    version: "c3.12.1-preview",
  };

  const snapshot = {
    snapshotRef: `fixture:catalog-v2:${objective}`,
    scope: {
      contextRef: "fixture:synthetic-gym",
      objectiveId: objective,
      levelId: "intermediate",
    },
    policy: policyKey,
    equipmentRevision: "fixture:equipment",
    configurationsRevision: "fixture:configurations",
    evidenceRevision: "fixture:evidence",
    exclusionsRevision: "fixture:exclusions",
    catalogRevision: "fixture:catalog",
  };

  const bind = (data) => ({
    snapshotRef: snapshot.snapshotRef,
    data,
  });

  const needs = {};
  const prescriptionNeeds = {};
  const selectionByNeed = {};
  const candidatesByNeed = {};
  const offers = [];
  const rules = [];
  const requiredFrequency = new Map();

  const frequencyRegions = Object.fromEntries(
    [...regionalAuditIds, "hip-abductors"].map(
      (region) => [region, "pending"]
    )
  );

  const availableEquipment = new Set(equipment);

  const balanced = objective !== "strength";

  const baseRegions = new Set(
    review.needs.filter((need) => need.required)
      .flatMap((need) => need.candidates)
      .flatMap((candidate) =>
        regionalReviewDefinitions.filter(
          (entry) =>
            entry.configurationId === candidate.configuration.id &&
            entry.configurationVersion === candidate.configuration.version
        ).map((entry) => entry.region)
      )
  );

  const orderedDays = [...calendarDays].sort((a, b) => a - b);

  const gap = (a, b) =>
    Math.min(Math.abs(a - b), 7 - Math.abs(a - b));

  const pairs = orderedDays.flatMap((first, index) =>
    orderedDays.slice(index + 1)
      .filter((second) => gap(first, second) >= 2)
      .map((second) => [first, second])
  ).sort((a, b) =>
    gap(b[0], b[1]) - gap(a[0], a[1])
  );

  if (!pairs.length) {
    throw new Error("NO_SPACED_FIXTURE_CALENDAR");
  }

  const separatePair = pairs.find(
    (pair) => pair.every((day) => !pairs[0].includes(day))
  );

  const regionalPairs = separatePair
    ? [pairs[0], separatePair]
    : pairs;

  const regionOrder = [...regionalAuditIds, "hip-abductors"];

  function regionalDays(region) {
    return regionalPairs[
      regionOrder.indexOf(region) % regionalPairs.length
    ];
  }

  for (const need of review.needs) {
    if (need.kind === "contextual" && !need.required) {
      continue;
    }

    const groups = new Map();

    for (const candidate of need.candidates) {
      const regions = regionalReviewDefinitions.filter(
        (entry) =>
          entry.configurationId === candidate.configuration.id &&
          entry.configurationVersion === candidate.configuration.version
      );

      for (const entry of regions) {
        for (const role of candidate.proposedRoles) {
          if (
            !["strength", "volume", "functional"].includes(role) ||
            (role === "functional") !== (entry.intent === "functional")
          ) {
            continue;
          }

          const groupId = [
            need.needId,
            entry.region,
            role,
          ].join(":");

          if (!groups.has(groupId)) {
            groups.set(groupId, {
              region: entry.region,
              role,
              candidates: [],
            });
          }

          groups.get(groupId).candidates.push(candidate);
        }
      }
    }

    if (need.required && groups.size === 0) {
      throw new Error(`MISSING_REQUIRED_GROUP:${need.needId}`);
    }

    for (const [needId, group] of groups) {
      const { region, role } = group;

      // En esta simulacion, la cobertura precede al enfasis.
      if (
        balanced &&
        !need.required &&
        baseRegions.has(region)
      ) {
        continue;
      }

      const mandatory =
        need.required ||
        (balanced && region !== "hip-abductors");
      const stimulusId = `fixture:${needId}`;

      needs[needId] = {
        kind: mandatory ? "required" : "complementary",
      };

      prescriptionNeeds[needId] = {
        stimulusId,
        role,
        intensity:
          role === "strength"
            ? "force"
            : role === "functional"
              ? "quality"
              : "volume",
      };

      selectionByNeed[needId] = {
        stimulusId,
        ordering: "ADEQUACY_THEN_CONTINUITY_V1",
        priorities: [],
      };

      candidatesByNeed[needId] = [];

      const complementaryRoles =
        objective === "cuerpo_griego" &&
        [...groups.values()].some(
          (other) =>
            other.region === region &&
            other.role !== role &&
            other.role !== "functional"
        );

      rules.push({
        needId,
        method:
          role === "strength"
            ? "force"
            : role === "functional"
              ? "functional"
              : "volume",
        phase: "habitual",
        exposures:
          complementaryRoles && mandatory ? 1 : 2,
      });

      if (mandatory) {
        frequencyRegions[region] = "applicable";
        const channel = role === "functional" ? "functional" : "muscular";
        const id = `frequency:${region}:${channel}`;
        requiredFrequency.set(id, { id, kind: "frequency", importance: "required", region, channel, minDays: 2 });
      }

      for (const candidate of group.candidates) {
        const definition = definitions.find(
          (item) =>
            item.configurationId === candidate.configuration.id &&
            versionOf(item) === candidate.configuration.version &&
            `kinetic:${item.externalId}` === candidate.identityId
        );

        if (!definition) {
          throw new Error("INVALID_FIXTURE_CONFIGURATION");
        }

        if (
          !definition.equipment.every(
            (item) => availableEquipment.has(item)
          )
        ) {
          continue;
        }

        const member = {
          identity: {
            id: candidate.identityId,
            version: "fixture:identity",
          },
          configuration: { ...candidate.configuration },
        };

        const scope = {
          ...member,
          needId,
          contextRef: snapshot.scope.contextRef,
          policy: policyKey,
        };

        // Hechos ficticios para probar el orquestador.
        // Nunca deben utilizarse como evidencia operativa.
        candidatesByNeed[needId].push({
          ...member,
          approval: {
            scope,
            status: "approved",
          },
          requirements: {
            setup: {
              required: true,
              kind: "contextual",
              allowedSources: ["context_check"],
            },
          },
          evidence: [{
            scope,
            ref: "fixture:simulated-setup",
            requirementId: "setup",
            source: "context_check",
            outcome: "confirmed",
          }],
        });

        selectionByNeed[needId].priorities.push({
          ...member,
          role: "GENERAL",
          adequacy: preferredConfigurations.includes(
            definition.configurationId
          )
            ? "PREFERRED"
            : "SUITABLE",
          evidenceRef: "fixture:experimental-priority",
        });

        const combination = fixtureDose(role, definition);

        const days = regionalDays(region);

        const pairedRole = complementaryRoles && mandatory;

        const availableDays = pairedRole
          ? [role === "strength" ? days[0] : days[1]]
          : [...days];

        const additionalSets =
          balanced &&
          mandatory &&
          role === "volume" &&
          resolved.profile.emphasis.slice(0, 2).includes(region)
            ? pairedRole ? 2 : 1
            : 0;

        offers.push({
          needId,
          candidate: member,
          familyId: `fixture:${definition.configurationId}`,
          contributions: [{ region, kind: role === "functional" ? "functional" : "direct" }],
          combinationRef: `fixture:combination:${needId}`,
          availableDays,
          dose: combination.dose,
          sets: combination.sets + additionalSets,
          workSeconds: combination.workSeconds,
          pauseSeconds: combination.pauseSeconds,
          transitionSeconds: 45,
        });
      }
    }
  }

  return {
    planning: {
      validity: {
        snapshot,
        evaluatedAt: 100,
        validUntil: 200,
      },
      policy: bind({
        ...policyKey,
        context: { ...snapshot.scope },
        needs,
        cycleCheckIds: [],
        selectionByNeed,
      }),
      facts: bind({
        requestedContextIds: [],
        excludedIdentityIds: [...excludedIdentityIds],
        candidatesByNeed,
        continuityByNeed: {},
      }),
    },
    current: structuredClone(snapshot),
    at: 100,
    quantitative: {
      schemaVersion: 1,
      hypothesisVersion: quantitativeHypotheses.version,
      ratification: "SYNTHETIC_ONLY",
      ratificationRef: "fixture:c3.11.1",
      rules,
      complementarySetBudget,
      prescription: {
        schemaVersion: 2,
        key: policyKey,
        objective,
        profile: resolved.profile,
        levels: {
          resistance: "intermediate",
        },
        needs: prescriptionNeeds,
        completion: {
          version: "c3.12.1-preview-minima",
          scope: "SYNTHETIC_ONLY",
          criteria: [
            { id: "session-count", kind: "sessions", importance: "required", count: calendarDays.length },
            { id: "session-time", kind: "session_time", importance: "required", maxSeconds: minutes * 60 },
            ...Object.entries(needs).filter(([, need]) => need.kind === "required").map(([needId]) => ({
              id: `need:${needId}`, kind: "need", importance: "required", needId,
            })),
            ...requiredFrequency.values(),
            ...resolved.profile.emphasis.map((region) => ({
              id: `preference:${region}`, kind: "frequency", importance: "preferred", region, channel: "muscular", minDays: 2,
            })),
          ],
        },
        frequency: {
          regions: frequencyRegions,
          recovery: {
            status: "unassessed",
            constraintRefs: [],
          },
        },
        provenance: {
          sourceRef: "fixture:catalog-preview",
          approval: { status: "draft" },
        },
      },
    },
    fixture: {
      snapshotRef: snapshot.snapshotRef,
      offers,
      pairs: [],
      calendar: calendarDays.map((day) => ({
        day,
        preparationSeconds: 600,
        reserveSeconds: 300,
        maxSeconds: minutes * 60,
      })),
    },
  };
}

export function previewCatalogMicrocycle(options) {
  return composeSyntheticMicrocycle(
    buildCatalogPreviewFixture(options)
  );
}
