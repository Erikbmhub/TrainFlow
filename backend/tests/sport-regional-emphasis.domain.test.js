import test from "node:test";
import assert from "node:assert/strict";

import {
  resolveRegionalEmphasis,
} from "../src/services/sport-regional-emphasis.domain.ts";

import {
  selectableEmphasisRegions,
  regionalEmphasisPresets,
} from "../src/data/catalog-v2/regional-emphasis-definitions.ts";

function resolved(input) {
  const result = resolveRegionalEmphasis(input);
  assert.equal(result.status, "RESOLVED");
  return result;
}

test("RE-01: perfil masculino con enfasis inicial configurable", () => {
  const result = resolved({ kind: "male" });

  assert.equal(result.source, "preset");

  for (const region of [
    "chest",
    "lats",
    "upper-back",
    "lateral-deltoid",
    "posterior-deltoid",
  ]) {
    assert.ok(result.profile.emphasis.includes(region));
  }
});

test("RE-02: perfil femenino con enfasis inicial configurable", () => {
  const result = resolved({ kind: "female" });

  assert.equal(result.source, "preset");

  for (const region of [
    "glutes",
    "quadriceps",
    "hamstrings",
    "hip-abductors",
  ]) {
    assert.ok(result.profile.emphasis.includes(region));
  }
});

test("RE-03: perfil personalizado inicialmente neutro", () => {
  const result = resolved({ kind: "custom" });

  assert.deepEqual(result.profile.emphasis, []);
});

test("RE-04: cualquier perfil puede seleccionar cualquier region", () => {
  for (const kind of ["male", "female", "custom"]) {
    const result = resolved({
      kind,
      emphasis: selectableEmphasisRegions,
    });

    assert.equal(result.source, "explicit");

    assert.deepEqual(
      result.profile.emphasis,
      selectableEmphasisRegions
    );
  }
});

test("RE-05: un enfasis explicito vacio elimina el preestablecido", () => {
  for (const kind of ["male", "female", "custom"]) {
    const result = resolved({
      kind,
      emphasis: [],
    });

    assert.equal(result.source, "explicit");
    assert.deepEqual(result.profile.emphasis, []);
  }
});

test("RE-06: conserva el orden de preferencias del usuario", () => {
  const emphasis = ["glutes", "chest", "lats"];

  const result = resolved({
    kind: "custom",
    emphasis,
  });

  assert.deepEqual(result.profile.emphasis, emphasis);
});

test("RE-07: rechaza regiones desconocidas", () => {
  assert.deepEqual(
    resolveRegionalEmphasis({
      kind: "male",
      emphasis: ["invalid-region"],
    }),
    {
      status: "INVALID_PROFILE",
      reason: "UNKNOWN_REGION",
      region: "invalid-region",
    }
  );
});

test("RE-08: rechaza duplicados sin alterar preferencias", () => {
  assert.deepEqual(
    resolveRegionalEmphasis({
      kind: "female",
      emphasis: ["glutes", "glutes"],
    }),
    {
      status: "INVALID_PROFILE",
      reason: "DUPLICATE_REGION",
      region: "glutes",
    }
  );
});

test("RE-09: rechaza perfiles desconocidos y claves heredadas", () => {
  for (const kind of [
    "unknown",
    "__proto__",
    "constructor",
    "toString",
  ]) {
    assert.deepEqual(
      resolveRegionalEmphasis({ kind }),
      {
        status: "INVALID_PROFILE",
        reason: "UNKNOWN_PROFILE",
      }
    );
  }
});

test("RE-10: rechaza estructuras invalidas de enfasis", () => {
  for (const emphasis of [null, 5, "glutes", {}]) {
    assert.deepEqual(
      resolveRegionalEmphasis({
        kind: "custom",
        emphasis,
      }),
      {
        status: "INVALID_PROFILE",
        reason: "INVALID_EMPHASIS",
      }
    );
  }
});

test("RE-11: no modifica entradas ni datos preestablecidos", () => {
  const emphasis = Object.freeze(["chest", "glutes"]);

  const input = Object.freeze({
    kind: "custom",
    emphasis,
  });

  const result = resolved(input);

  assert.notStrictEqual(
    result.profile.emphasis,
    emphasis
  );

  assert.deepEqual(emphasis, ["chest", "glutes"]);

  const preset = resolved({ kind: "male" });

  assert.notStrictEqual(
    preset.profile.emphasis,
    regionalEmphasisPresets.male
  );
});

test("RE-12: determinismo y regiones canonicas sin duplicados", () => {
  assert.equal(selectableEmphasisRegions.length, 14);

  assert.equal(
    new Set(selectableEmphasisRegions).size,
    14
  );

  for (const kind of ["male", "female", "custom"]) {
    assert.deepEqual(
      resolveRegionalEmphasis({ kind }),
      resolveRegionalEmphasis({ kind })
    );
  }
});

test("RE-13: el perfil no concede elegibilidad ni altera minimos", () => {
  const result = resolved({
    kind: "female",
    emphasis: ["chest", "triceps"],
  });

  assert.deepEqual(
    Object.keys(result.profile).sort(),
    ["emphasis", "kind"]
  );

  assert.equal(
    Object.hasOwn(result, "operationallyAuthorized"),
    false
  );
});

test("RE-14: distingue los tres haces del deltoides", () => {
  const result = resolved({
    kind: "custom",
    emphasis: [
      "anterior-deltoid",
      "lateral-deltoid",
      "posterior-deltoid",
    ],
  });

  assert.equal(result.profile.emphasis.length, 3);
});
