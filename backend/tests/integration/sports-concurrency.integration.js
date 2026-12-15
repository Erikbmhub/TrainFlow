import { openExecution, WorkoutSession } from "../helpers/sports.helpers.js";
// ======================================================
// BLOQUE 1: IMPORTACIONES
// ======================================================

// Importamos el ejecutor de pruebas y las herramientas de comprobación.
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

// Importamos la infraestructura compartida de pruebas deportivas.
import {
  TrainingPlan,
  Workout,
  WorkoutExercise,
  Exercise,
  ExerciseHistory,
  withTestUsers,
  loginUser,
  authenticatedRequest,
  PLAN_PARAMETERS,
  createTestPlan,
} from "../helpers/sports.helpers.js";

// ======================================================
// BLOQUE 2: FUNCIONES AUXILIARES
// ======================================================

// Recuperamos ejercicios compatibles con peso y repeticiones.
async function getWeightExercises(planId) {
  const workouts = await Workout.findAll({
    where: { plan_id: planId },
    attributes: ["id", "day_number"],
    order: [["day_number", "ASC"]],
  });

  const exercises = await WorkoutExercise.findAll({
    where: {
      workout_id: workouts.map((workout) => workout.id),
    },
    include: [
      {
        model: Exercise,
        as: "exercise",
        where: { tracking_type: "weight_reps" },
        required: true,
      },
    ],
  });

  assert.ok(exercises.length > 0);

  exercises.sort((a, b) => workouts.findIndex(w => w.id === a.workout_id)
    - workouts.findIndex(w => w.id === b.workout_id));
  assert.equal(exercises[0].workout_id, workouts[0].id);
  return exercises;
}

// Construimos los datos válidos de una serie deportiva.
function createSetData() {
  return {
    session_uuid: randomUUID(),
    set_number: 1,
    weight_kg: 40,
    reps: 10,
    rpe: 7,
  };
}

// Enviamos una petición para registrar una serie.
function registerSet(session, exerciseId, data) {
  return authenticatedRequest(
    session,
    "post",
    `/api/workout-exercises/${exerciseId}/sets`,
  ).send(data);
}

// Enviamos una petición para cambiar el estado de un plan.
function changePlanStatus(session, planId, status) {
  return authenticatedRequest(
    session,
    "patch",
    `/api/plans/${planId}/status`,
  ).send({ status });
}

// ======================================================
// BLOQUE 3: CONCURRENCIA DE PLANES
// ======================================================

// Comprobamos la creación simultánea de planes activos.
test("La creación simultánea permite un único plan activo", async () => {
  await withTestUsers(["user"], async ([user]) => {
    const session = await loginUser(user);

    // Enviamos dos solicitudes de creación concurrentes.
    const responses = await Promise.all([
      authenticatedRequest(session, "post", "/api/plans").send(PLAN_PARAMETERS),

      authenticatedRequest(session, "post", "/api/plans").send(PLAN_PARAMETERS),
    ]);

    // Una solicitud debe completarse y la otra debe rechazarse.
    assert.deepEqual(
      responses.map((response) => response.status).sort(),
      [201, 409],
    );

    // Verificamos directamente los planes almacenados.
    assert.equal(
      await TrainingPlan.count({
        where: { user_id: user.id },
      }),
      1,
    );

    assert.equal(
      await TrainingPlan.count({
        where: {
          user_id: user.id,
          status: "active",
        },
      }),
      1,
    );
  });
});

// Comprobamos la reactivación simultánea de dos planes pausados.
test("La reactivación simultánea permite un único plan activo", async () => {
  await withTestUsers(["user"], async ([user]) => {
    const session = await loginUser(user);

    // Creamos y pausamos el primer plan.
    const planA = await createTestPlan(session);

    assert.equal(
      (await changePlanStatus(session, planA.id, "paused")).status,
      200,
    );

    // Creamos y pausamos el segundo plan.
    const planB = await createTestPlan(session);

    assert.equal(
      (await changePlanStatus(session, planB.id, "paused")).status,
      200,
    );

    // Intentamos reactivar ambos planes concurrentemente.
    const responses = await Promise.all([
      changePlanStatus(session, planA.id, "active"),
      changePlanStatus(session, planB.id, "active"),
    ]);

    assert.deepEqual(
      responses.map((response) => response.status).sort(),
      [200, 409],
    );

    // Comprobamos que se conserva un plan activo y otro pausado.
    const plans = await TrainingPlan.findAll({
      where: { user_id: user.id },
    });

    assert.equal(plans.length, 2);

    assert.deepEqual(plans.map((plan) => plan.status).sort(), [
      "active",
      "paused",
    ]);
  });
});

// ======================================================
// BLOQUE 4: CONCURRENCIA DEL HISTORIAL DEPORTIVO
// ======================================================

// Comprobamos el registro concurrente de una misma serie.
test("El registro simultáneo impide duplicar una serie", async () => {
  await withTestUsers(["user"], async ([user]) => {
    const session = await loginUser(user);
    const plan = await createTestPlan(session);

    const [exercise] = await getWeightExercises(plan.id);
    const data = createSetData();
    const executionId = await openExecution(session, exercise, data);

    // Enviamos dos solicitudes con los mismos datos deportivos.
    const responses = await Promise.all([
      registerSet(session, exercise.id, data),
      registerSet(session, exercise.id, data),
    ]);

    assert.deepEqual(
      responses.map((response) => response.status).sort(),
      [201, 409],
    );

    // Verificamos que solo se almacena una serie.
    assert.equal(
      await ExerciseHistory.count({
        where: {
          workout_exercise_id: exercise.id,
          workout_session_id: executionId,
          set_number: data.set_number,
        },
      }),
      1,
    );
  });
});

// Comprobamos que una ejecución no pertenece a dos entrenamientos.
test("Impide reutilizar una ejecución en entrenamientos diferentes del mismo usuario", async () => {
  await withTestUsers(["user"], async ([user]) => {
    const session = await loginUser(user);
    const plan = await createTestPlan(session);

    const exercises = await getWeightExercises(plan.id);

    // Seleccionamos ejercicios de dos entrenamientos diferentes.
    const exerciseA = exercises[0];

    const exerciseB = exercises.find(
      (exercise) => exercise.workout_id !== exerciseA.workout_id,
    );

    assert.ok(exerciseB);

    // Reutilizamos el mismo identificador de ejecución.
    const data = createSetData();
    const executionId = await openExecution(session, exerciseA, data);

    const responses = await Promise.all([
      registerSet(session, exerciseA.id, data),
      registerSet(session, exerciseB.id, data),
    ]);

    assert.deepEqual(
      responses.map((response) => response.status).sort(),
      [201, 409],
    );

    // Verificamos que la ejecución solo contiene la serie aceptada.
    assert.equal(
      await ExerciseHistory.count({
        where: {
          workout_exercise_id: [exerciseA.id, exerciseB.id],
          workout_session_id: executionId,
        },
      }),
      1,
    );
  });
});

// Comprobamos el registro de una serie mientras se pausa un plan.
test("El registro concurrente con la pausa mantiene la coherencia del plan", async () => {
  await withTestUsers(["user"], async ([user]) => {
    const session = await loginUser(user);
    const plan = await createTestPlan(session);

    const [exercise] = await getWeightExercises(plan.id);
    const data = createSetData();
    const executionId = await openExecution(session, exercise, data);

    const [registration, pause] = await Promise.all([
      registerSet(session, exercise.id, data),
      changePlanStatus(session, plan.id, "paused"),
    ]);

    assert.equal(pause.status, 200);

    // El registro depende del orden de adquisición de los bloqueos.
    assert.ok([201, 409].includes(registration.status));

    const savedPlan = await TrainingPlan.findByPk(plan.id);

    assert.ok(savedPlan);
    assert.equal(savedPlan.status, "paused");

    // Comprobamos la correspondencia entre la respuesta y PostgreSQL.
    const savedSets = await ExerciseHistory.count({
      where: {
        workout_exercise_id: exercise.id,
        workout_session_id: executionId,
      },
    });

    assert.equal(savedSets, registration.status === 201 ? 1 : 0);

    // Verificamos que el plan pausado rechaza nuevas series.
    const rejectedRegistration = await registerSet(
      session,
      exercise.id,
      createSetData(),
    );

    assert.equal(rejectedRegistration.status, 409);
  });
});

// ======================================================
// BLOQUE 5: CONCURRENCIA DE ELIMINACIONES
// ======================================================

// Comprobamos el registro de una serie mientras se elimina un plan.
test("La eliminación concurrente de un plan no deja registros huérfanos", async () => {
  await withTestUsers(["user"], async ([user]) => {
    const session = await loginUser(user);
    const plan = await createTestPlan(session);

    const [exercise] = await getWeightExercises(plan.id);
    const data = createSetData();
    const executionId = await openExecution(session, exercise, data);

    // Recuperamos los registros dependientes antes de la eliminación.
    const workouts = await Workout.findAll({
      where: { plan_id: plan.id },
      attributes: ["id"],
    });

    const workoutIds = workouts.map((workout) => workout.id);

    const exercises = await WorkoutExercise.findAll({
      where: { workout_id: workoutIds },
      attributes: ["id"],
    });

    const exerciseIds = exercises.map((item) => item.id);

    // Enviamos las dos operaciones concurrentemente.
    const [registration, deletion] = await Promise.all([
      registerSet(session, exercise.id, data),

      authenticatedRequest(session, "delete", `/api/plans/${plan.id}`),
    ]);

    assert.equal(deletion.status, 204);

    // La serie se acepta antes de eliminar el plan o se rechaza después.
    assert.ok([201, 404].includes(registration.status));

    // Verificamos que desaparecen el plan y sus registros dependientes.
    assert.equal(await TrainingPlan.findByPk(plan.id), null);
    assert.equal(await WorkoutSession.findByPk(executionId), null);

    assert.equal(
      await Workout.count({
        where: { id: workoutIds },
      }),
      0,
    );

    assert.equal(
      await WorkoutExercise.count({
        where: { id: exerciseIds },
      }),
      0,
    );

    assert.equal(
      await ExerciseHistory.count({
        where: { workout_exercise_id: exerciseIds },
      }),
      0,
    );

    // Verificamos que el catálogo compartido permanece intacto.
    assert.ok(await Exercise.findByPk(exercise.exercise_id));
  });
});

// Comprobamos la eliminación concurrente de una misma serie.
test("La eliminación simultánea de una serie solo se completa una vez", async () => {
  await withTestUsers(["user"], async ([user]) => {
    const session = await loginUser(user);
    const plan = await createTestPlan(session);

    const [exercise] = await getWeightExercises(plan.id);

    const data = createSetData();
    await openExecution(session, exercise, data);
    const registration = await registerSet(
      session,
      exercise.id,
      data,
    );

    assert.equal(registration.status, 201);

    const historyId = registration.body.exerciseHistory.id;

    // Enviamos dos solicitudes para eliminar el mismo registro.
    const responses = await Promise.all([
      authenticatedRequest(
        session,
        "delete",
        `/api/exercise-history/${historyId}`,
      ),

      authenticatedRequest(
        session,
        "delete",
        `/api/exercise-history/${historyId}`,
      ),
    ]);

    assert.deepEqual(
      responses.map((response) => response.status).sort(),
      [204, 404],
    );

    // Verificamos la eliminación de la serie.
    assert.equal(await ExerciseHistory.findByPk(historyId), null);

    // Conservamos el plan y el ejercicio programado.
    assert.ok(await TrainingPlan.findByPk(plan.id));
    assert.ok(await WorkoutExercise.findByPk(exercise.id));
  });
});
// ======================================================
// BLOQUE 6: INTEGRIDAD TRANSACCIONAL Y ROLLBACK
// ======================================================

// Comprobamos que un fallo durante la eliminación
// revierte los cambios realizados dentro de la transacción.
test("Un fallo durante la eliminación del plan provoca un rollback completo", async (t) => {
  await withTestUsers(["user"], async ([user]) => {
    const session = await loginUser(user);
    const plan = await createTestPlan(session);

    const [exercise] = await getWeightExercises(plan.id);

    // Registramos una serie que deberá conservarse tras el rollback.
    const data = createSetData();
    await openExecution(session, exercise, data);
    const registration = await registerSet(
      session,
      exercise.id,
      data,
    );

    assert.equal(registration.status, 201);

    const historyId = registration.body.exerciseHistory.id;

    // Recuperamos los entrenamientos originales del plan.
    const workouts = await Workout.findAll({
      where: { plan_id: plan.id },
      attributes: ["id"],
    });

    const workoutIds = workouts.map((workout) => workout.id);

    // Recuperamos los ejercicios programados originales.
    const exercises = await WorkoutExercise.findAll({
      where: { workout_id: workoutIds },
      attributes: ["id"],
    });

    const exerciseIds = exercises.map((item) => item.id);

    // Simulamos un fallo al intentar eliminar los entrenamientos.
    const simulatedFailure = t.mock.method(Workout, "destroy", async () => {
      throw new Error("Fallo simulado para comprobar el rollback.");
    });

    try {
      // Intentamos eliminar el plan mediante la API.
      const response = await authenticatedRequest(
        session,
        "delete",
        `/api/plans/${plan.id}`,
      );

      // La aplicación debe responder con un error interno.
      assert.equal(response.status, 500);

      // Verificamos que se ha alcanzado el punto del fallo simulado.
      assert.equal(simulatedFailure.mock.callCount(), 1);
    } finally {
      // Restauramos el método original antes de continuar.
      simulatedFailure.mock.restore();
    }

    // Comprobamos que el plan original sigue existiendo.
    const savedPlan = await TrainingPlan.findByPk(plan.id);

    assert.ok(savedPlan);
    assert.equal(savedPlan.status, "active");
    assert.equal(savedPlan.user_id, user.id);

    // Comprobamos que se conservan todos los entrenamientos.
    assert.equal(
      await Workout.count({
        where: { id: workoutIds },
      }),
      workoutIds.length,
    );

    // Comprobamos que se conservan todos los ejercicios programados.
    assert.equal(
      await WorkoutExercise.count({
        where: { id: exerciseIds },
      }),
      exerciseIds.length,
    );

    // Comprobamos que el historial eliminado inicialmente se recupera.
    assert.ok(await ExerciseHistory.findByPk(historyId));

    // Comprobamos que el catálogo permanece intacto.
    assert.ok(await Exercise.findByPk(exercise.exercise_id));

    // Verificamos que el plan puede eliminarse después de restaurar
    // el funcionamiento normal del modelo.
    const successfulDeletion = await authenticatedRequest(
      session,
      "delete",
      `/api/plans/${plan.id}`,
    );

    assert.equal(successfulDeletion.status, 204);
    assert.equal(await TrainingPlan.findByPk(plan.id), null);
    assert.equal(await ExerciseHistory.findByPk(historyId), null);
  });
});
