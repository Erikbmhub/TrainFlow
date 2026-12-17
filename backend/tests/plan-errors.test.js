import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { DatabaseError, UniqueConstraintError } from "sequelize";
import { SportError } from "../src/errors/sport-error.ts";
import { sportErrorResponse } from "../src/controllers/sport-error-response.ts";
import { OFFLINE_DATABASE_URL } from "./helpers/test-database-urls.js";

process.env.NODE_ENV = "test";
process.env.DATABASE_URL = OFFLINE_DATABASE_URL;
const { sequelize } = await import("../src/config/database.js");
const { User, TrainingPlan, Exercise } = await import("../src/models/associations.js");
const { createPlan, getPlanById, updatePlanStatus } = await import("../src/services/plan.service.js");

const owner = randomUUID();
const id = randomUUID();
const index = "training_plans_user_active_idx";
const conflict = "Ya existe un plan de entrenamiento activo.";
const parameters = { gender: "male", goal: "strength", days_per_cycle: 3, session_minutes: 60 };

beforeEach(t => {
  const connection = t.mock.method(sequelize.connectionManager, "getConnection", async () => {
    throw new Error("Conexión prohibida durante la prueba");
  });
  t.after(() => assert.equal(connection.mock.callCount(), 0));
});

function databaseFailure(constraint, ErrorType = UniqueConstraintError) {
  const parent = Object.assign(new Error("detalle privado"), { constraint, sql: "SQL privado" });
  return ErrorType === UniqueConstraintError ? new UniqueConstraintError({ parent }) : new DatabaseError(parent);
}

for (const [label, failure, translated] of [
  ["índice de plan activo", databaseFailure(index), true],
  ["otra restricción única", databaseFailure("training_plans_pkey"), false],
  ["error SQL distinto con el mismo índice", databaseFailure(index, DatabaseError), false],
  ["mensaje coincidente sin restricción", new Error(conflict), false],
]) {
  test("Reactivación: " + label, async t => {
    const tx = { LOCK: { UPDATE: "UPDATE" } };
    let callbackError;
    t.mock.method(sequelize, "transaction", async callback => {
      try {
        return await callback(tx);
      } catch (error) {
        // Sequelize debe recibir el rechazo original antes de la traducción.
        callbackError = error;
        throw error;
      }
    });
    t.mock.method(User, "findByPk", async () => ({ id: owner }));
    t.mock.method(TrainingPlan, "findOne", async ({ where }) => where.id ? {
      id, status: "paused",
      async update(_data, options) {
        assert.equal(options.transaction, tx);
        throw failure;
      },
    } : null);

    await assert.rejects(updatePlanStatus(id, "active", owner), error => {
      assert.equal(callbackError, failure);
      if (translated) {
        assert.ok(error instanceof SportError);
        assert.equal(error.code, "ACTIVE_PLAN_EXISTS");
        assert.deepEqual(sportErrorResponse(error, "updatePlanStatus"), {
          status: 409, body: { message: conflict },
        });
      } else {
        assert.equal(error, failure);
        assert.deepEqual(sportErrorResponse(error, "updatePlanStatus"), {
          status: 500, body: { message: "Error al actualizar el estado del plan." },
        });
      }
      return true;
    });
  });
}

test("La consulta por propietario identifica el plan ausente con código interno", async t => {
  t.mock.method(TrainingPlan, "findOne", async () => null);
  await assert.rejects(getPlanById(id, owner), error =>
    error instanceof SportError && error.code === "PLAN_NOT_FOUND");
});

test("La generación traduce el catálogo vacío al código interno de plantilla", async t => {
  t.mock.method(Exercise, "findAll", async () => []);
  await assert.rejects(createPlan(parameters, owner), error =>
    error instanceof SportError && error.code === "TEMPLATE_INCOMPATIBLE");
});

test("Un fallo de lectura del catálogo conserva su identidad aunque coincida el texto", async t => {
  const failure = new Error("El catálogo de ejercicios está vacío.");
  t.mock.method(Exercise, "findAll", async () => { throw failure; });
  await assert.rejects(createPlan(parameters, owner), error => error === failure);
});
