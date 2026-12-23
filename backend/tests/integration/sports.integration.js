import { openExecution } from "../helpers/sports.helpers.js";
// ======================================================
// BLOQUE 1: IMPORTACIONES
// ======================================================

// Importamos el ejecutor de pruebas y las herramientas de comprobación.
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

// Importamos Supertest para comprobar las peticiones sin CSRF válido.
import request from "supertest";

// Importamos la infraestructura compartida de pruebas deportivas.
import {
  app,
  User,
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
  getTestWorkout,
  getSharedTestExercise,
} from "../helpers/sports.helpers.js";

// ======================================================
// BLOQUE 2: VALIDACIÓN DE PARÁMETROS Y PROTECCIÓN CSRF
// ======================================================

// Definimos un identificador ficticio con formato UUID válido.
const TEST_ID = "bbad7729-f6cf-454d-9cfb-51fd8c7f6a10";

test("Validación de parámetros con usuario autenticado", async (t) => {
  await withTestUsers(["user"], async ([user]) => {
    // Iniciamos una sesión real.
    const session = await loginUser(user);

    await t.test("Rechaza un UUID de plan incorrecto", async () => {
      const response = await authenticatedRequest(
        session,
        "get",
        "/api/plans/123",
      );

      assert.equal(response.status, 400);
    });

    await t.test("Rechaza parámetros incorrectos del plan", async () => {
      const response = await authenticatedRequest(
        session,
        "post",
        "/api/plans",
      ).send({
        gender: "invalid",
        goal: "invalid",
        days_per_cycle: 7,
        session_minutes: 15,
      });

      assert.equal(response.status, 400);
    });

    await t.test("Rechaza un RPE incorrecto", async () => {
      const response = await authenticatedRequest(
        session,
        "post",
        `/api/workout-exercises/${TEST_ID}/sets`,
      ).send({
        session_uuid: randomUUID(),
        set_number: 1,
        weight_kg: 20,
        reps: 10,
        rpe: 15,
      });

      assert.equal(response.status, 400);
    });
  });
});

// Comprobamos la protección CSRF de las operaciones deportivas.
test("Las escrituras deportivas requieren un token CSRF válido", async (t) => {
  await withTestUsers(["user"], async ([user]) => {
    // Iniciamos una sesión real.
    const session = await loginUser(user);

    // Definimos las operaciones deportivas de escritura.
    const routes = [
      ["post", "/api/plans"],
      ["patch", `/api/plans/${TEST_ID}/status`],
      ["delete", `/api/plans/${TEST_ID}`],
      ["post", `/api/workout-exercises/${TEST_ID}/sets`],
      ["delete", `/api/exercise-history/${TEST_ID}`],
    ];

    for (const [method, path] of routes) {
      await t.test(`${method.toUpperCase()} ${path}`, async () => {
        // Enviamos una petición autenticada sin cabecera CSRF.
        const missingToken = await request(app)
          [method](path)
          .set("Cookie", session.cookies);

        assert.equal(missingToken.status, 403);

        // Enviamos una petición con un token CSRF incorrecto.
        const invalidToken = await request(app)
          [method](path)
          .set("Cookie", session.cookies)
          .set("x-csrf-token", "token-incorrecto");

        assert.equal(invalidToken.status, 403);
      });
    }
  });
});

// ======================================================
// BLOQUE 3: CREACIÓN Y AISLAMIENTO DE PLANES
// ======================================================

// Comprobamos la creación y el aislamiento de planes entre usuarios.
test("Cada usuario dispone de sus propios planes de entrenamiento", async (t) => {
  await withTestUsers(["user", "user"], async ([userA, userB]) => {
    // Iniciamos una sesión independiente para cada usuario.
    const sessionA = await loginUser(userA);
    const sessionB = await loginUser(userB);

    // Creamos un plan activo para cada usuario.
    const planA = await createTestPlan(sessionA);
    const planB = await createTestPlan(sessionB);

    await t.test("Permite un plan activo por cada usuario", async () => {
      assert.notEqual(planA.id, planB.id);
      assert.equal(planA.user_id, userA.id);
      assert.equal(planB.user_id, userB.id);
      assert.equal(planA.status, "active");
      assert.equal(planB.status, "active");
    });

    await t.test("Impide crear un segundo plan activo", async () => {
      const response = await authenticatedRequest(
        sessionA,
        "post",
        "/api/plans",
      ).send(PLAN_PARAMETERS);

      assert.equal(response.status, 409);
    });

    await t.test("Cada usuario consulta únicamente sus planes", async () => {
      const responseA = await authenticatedRequest(
        sessionA,
        "get",
        "/api/plans",
      );

      const responseB = await authenticatedRequest(
        sessionB,
        "get",
        "/api/plans",
      );

      assert.equal(responseA.status, 200);
      assert.equal(responseB.status, 200);

      assert.deepEqual(
        responseA.body.map((plan) => plan.id),
        [planA.id],
      );

      assert.deepEqual(
        responseB.body.map((plan) => plan.id),
        [planB.id],
      );
    });

    await t.test("Cada usuario recupera su propio plan activo", async () => {
      const responseA = await authenticatedRequest(
        sessionA,
        "get",
        "/api/plans/active",
      );

      const responseB = await authenticatedRequest(
        sessionB,
        "get",
        "/api/plans/active",
      );

      assert.equal(responseA.status, 200);
      assert.equal(responseB.status, 200);

      assert.equal(responseA.body.id, planA.id);
      assert.equal(responseB.body.id, planB.id);
    });

    await t.test("Permite consultar un plan propio", async () => {
      const response = await authenticatedRequest(
        sessionA,
        "get",
        `/api/plans/${planA.id}`,
      );

      assert.equal(response.status, 200);
      assert.equal(response.body.id, planA.id);
    });

    await t.test("Impide consultar un plan ajeno", async () => {
      const response = await authenticatedRequest(
        sessionA,
        "get",
        `/api/plans/${planB.id}`,
      );

      assert.equal(response.status, 404);
    });

    await t.test("Impide consultar el progreso de un plan ajeno", async () => {
      const response = await authenticatedRequest(
        sessionA,
        "get",
        `/api/plans/${planB.id}/progress`,
      );

      assert.equal(response.status, 404);
    });

    await t.test("Impide modificar el estado de un plan ajeno", async () => {
      const response = await authenticatedRequest(
        sessionA,
        "patch",
        `/api/plans/${planB.id}/status`,
      ).send({
        status: "paused",
      });

      assert.equal(response.status, 404);
    });

    await t.test("Impide eliminar un plan ajeno", async () => {
      const response = await authenticatedRequest(
        sessionA,
        "delete",
        `/api/plans/${planB.id}`,
      );

      assert.equal(response.status, 404);
    });

    await t.test("El plan ajeno permanece intacto en PostgreSQL", async () => {
      const plan = await TrainingPlan.findByPk(planB.id);

      assert.ok(plan);
      assert.equal(plan.user_id, userB.id);
      assert.equal(plan.status, "active");
    });
  });
});

// ======================================================
// BLOQUE 4: AISLAMIENTO DE ENTRENAMIENTOS Y EJERCICIOS
// ======================================================

// Comprobamos el aislamiento de los registros dependientes del plan.
test("Los entrenamientos y ejercicios pertenecen únicamente a su propietario", async (t) => {
  await withTestUsers(["user", "admin"], async ([userA, userB]) => {
    // Iniciamos una sesión de usuario y otra de administrador.
    const sessionA = await loginUser(userA);
    const sessionB = await loginUser(userB);

    // Creamos un plan deportivo para cada usuario.
    const planA = await createTestPlan(sessionA);
    const planB = await createTestPlan(sessionB);

    // Recuperamos los entrenamientos y ejercicios de ambos planes.
    const dataA = await getTestWorkout(planA.id);
    const dataB = await getTestWorkout(planB.id);

    await t.test("Permite consultar un entrenamiento propio", async () => {
      const response = await authenticatedRequest(
        sessionA,
        "get",
        `/api/workouts/${dataA.workout.id}`,
      );

      assert.equal(response.status, 200);
      assert.equal(response.body.id, dataA.workout.id);
    });

    await t.test("Impide consultar un entrenamiento ajeno", async () => {
      const response = await authenticatedRequest(
        sessionA,
        "get",
        `/api/workouts/${dataB.workout.id}`,
      );

      assert.equal(response.status, 404);
    });

    await t.test("Permite consultar el progreso propio", async () => {
      const response = await authenticatedRequest(
        sessionA,
        "get",
        `/api/workouts/${dataA.workout.id}/progress`,
      );

      assert.equal(response.status, 200);
    });

    await t.test("Impide consultar el progreso ajeno", async () => {
      const response = await authenticatedRequest(
        sessionA,
        "get",
        `/api/workouts/${dataB.workout.id}/progress`,
      );

      assert.equal(response.status, 404);
    });

    await t.test(
      "Permite consultar un ejercicio programado propio",
      async () => {
        const response = await authenticatedRequest(
          sessionA,
          "get",
          `/api/workout-exercises/${dataA.workoutExercise.id}`,
        );

        assert.equal(response.status, 200);
        assert.equal(response.body.id, dataA.workoutExercise.id);
      },
    );

    await t.test("Impide consultar un ejercicio programado ajeno", async () => {
      const response = await authenticatedRequest(
        sessionA,
        "get",
        `/api/workout-exercises/${dataB.workoutExercise.id}`,
      );

      assert.equal(response.status, 404);
    });

    await t.test("Permite consultar el historial propio", async () => {
      const response = await authenticatedRequest(
        sessionA,
        "get",
        `/api/workout-exercises/${dataA.workoutExercise.id}/history`,
      );

      assert.equal(response.status, 200);
      assert.deepEqual(response.body, []);
    });

    await t.test("Impide consultar el historial ajeno", async () => {
      const response = await authenticatedRequest(
        sessionA,
        "get",
        `/api/workout-exercises/${dataB.workoutExercise.id}/history`,
      );

      assert.equal(response.status, 404);
    });

    await t.test("Impide registrar series en ejercicios ajenos", async () => {
      const response = await authenticatedRequest(
        sessionA,
        "post",
        `/api/workout-exercises/${dataB.workoutExercise.id}/sets`,
      ).send({
        session_uuid: randomUUID(),
        set_number: 1,
        weight_kg: 20,
        reps: 10,
        rpe: 7,
      });

      assert.equal(response.status, 404);
    });

    await t.test(
      "El administrador también respeta el aislamiento personal",
      async () => {
        const response = await authenticatedRequest(
          sessionB,
          "get",
          `/api/plans/${planA.id}`,
        );

        assert.equal(response.status, 404);
      },
    );

    await t.test(
      "El administrador puede consultar su propio plan deportivo",
      async () => {
        const response = await authenticatedRequest(
          sessionB,
          "get",
          `/api/plans/${planB.id}`,
        );

        assert.equal(response.status, 200);
        assert.equal(response.body.id, planB.id);
      },
    );
  });
});

// ======================================================
// BLOQUE 5: REGISTRO Y AISLAMIENTO DEL HISTORIAL
// ======================================================

// Comprobamos el registro y aislamiento del historial deportivo.
test("El historial deportivo permanece aislado entre usuarios", async (t) => {
  await withTestUsers(["user", "user"], async ([userA, userB]) => {
    const sessionA = await loginUser(userA);
    const sessionB = await loginUser(userB);

    const planA = await createTestPlan(sessionA);
    const planB = await createTestPlan(sessionB);

    const { exerciseA, exerciseB, exerciseId } = await getSharedTestExercise(
      planA.id,
      planB.id,
    );

    // Utilizamos el mismo UUID de ejecución para comprobar
    // que las sesiones deportivas se aíslan por propietario.
    const sessionUuid = randomUUID();

    const setData = {
      session_uuid: sessionUuid,
      set_number: 1,
      weight_kg: 40,
      reps: 10,
      rpe: 7,
    };

    // Registramos una serie diferente para cada usuario.
    await openExecution(sessionA, exerciseA, setData);
    await openExecution(sessionB, exerciseB, setData);
    const responseA = await authenticatedRequest(
      sessionA,
      "post",
      `/api/workout-exercises/${exerciseA.id}/sets`,
    ).send(setData);

    const responseB = await authenticatedRequest(
      sessionB,
      "post",
      `/api/workout-exercises/${exerciseB.id}/sets`,
    ).send({
      ...setData,
      weight_kg: 80,
    });

    assert.equal(responseA.status, 201);
    assert.equal(responseB.status, 201);

    const historyA = responseA.body.exerciseHistory;
    const historyB = responseB.body.exerciseHistory;

    await t.test("Cada serie pertenece a su ejercicio programado", async () => {
      assert.notEqual(historyA.id, historyB.id);

      assert.equal(historyA.workout_exercise_id, exerciseA.id);

      assert.equal(historyB.workout_exercise_id, exerciseB.id);
    });

    await t.test("Impide registrar una serie duplicada", async () => {
      const response = await authenticatedRequest(
        sessionA,
        "post",
        `/api/workout-exercises/${exerciseA.id}/sets`,
      ).send(setData);

      assert.equal(response.status, 409);
      assert.equal(response.body.message, "Esta serie ya está registrada.");
    });

    await t.test(
      "Cada usuario consulta únicamente su historial programado",
      async () => {
        const response = await authenticatedRequest(
          sessionA,
          "get",
          `/api/workout-exercises/${exerciseA.id}/history`,
        );

        assert.equal(response.status, 200);
        assert.equal(response.body.length, 1);
        assert.equal(response.body[0].id, historyA.id);
        assert.equal(Number(response.body[0].weight_kg), 40);
      },
    );

    await t.test("El historial global del ejercicio está aislado", async () => {
      const globalA = await authenticatedRequest(
        sessionA,
        "get",
        `/api/exercises/${exerciseId}/history`,
      );

      const globalB = await authenticatedRequest(
        sessionB,
        "get",
        `/api/exercises/${exerciseId}/history`,
      );

      assert.equal(globalA.status, 200);
      assert.equal(globalB.status, 200);

      assert.deepEqual(
        globalA.body.map((history) => history.id),
        [historyA.id],
      );

      assert.deepEqual(
        globalB.body.map((history) => history.id),
        [historyB.id],
      );

      assert.equal(Number(globalA.body[0].weight_kg), 40);
      assert.equal(Number(globalB.body[0].weight_kg), 80);
    });

    await t.test("Impide eliminar una serie de otro usuario", async () => {
      const response = await authenticatedRequest(
        sessionA,
        "delete",
        `/api/exercise-history/${historyB.id}`,
      );

      assert.equal(response.status, 404);

      // Verificamos que el registro ajeno permanece intacto.
      const savedHistory = await ExerciseHistory.findByPk(historyB.id);

      assert.ok(savedHistory);
      assert.equal(Number(savedHistory.weight_kg), 80);
    });

    await t.test("Permite eliminar una serie propia", async () => {
      const response = await authenticatedRequest(
        sessionA,
        "delete",
        `/api/exercise-history/${historyA.id}`,
      );

      assert.equal(response.status, 204);

      assert.equal(await ExerciseHistory.findByPk(historyA.id), null);

      // Comprobamos que la serie del otro usuario sigue existiendo.
      assert.ok(await ExerciseHistory.findByPk(historyB.id));

      // Comprobamos que el ejercicio programado no se elimina.
      assert.ok(await WorkoutExercise.findByPk(exerciseA.id));

      // Comprobamos que el catálogo permanece intacto.
      assert.ok(await Exercise.findByPk(exerciseId));
    });

    await t.test(
      "Rechaza eliminar nuevamente una serie inexistente",
      async () => {
        const response = await authenticatedRequest(
          sessionA,
          "delete",
          `/api/exercise-history/${historyA.id}`,
        );

        assert.equal(response.status, 404);
      },
    );
  });
});

// ======================================================
// BLOQUE 6: ELIMINACIÓN COMPLETA DE PLANES
// ======================================================

// Comprobamos la eliminación de un plan y sus registros dependientes.
test("La eliminación de un plan respeta la integridad y el aislamiento de datos", async (t) => {
  await withTestUsers(["user", "user"], async ([userA, userB]) => {
    // Iniciamos las sesiones de los usuarios temporales.
    const sessionA = await loginUser(userA);
    const sessionB = await loginUser(userB);

    // Creamos un plan para cada usuario.
    const planA = await createTestPlan(sessionA);
    const planB = await createTestPlan(sessionB);

    // Recuperamos un ejercicio compatible de ambos planes.
    const { exerciseA, exerciseB, exerciseId } = await getSharedTestExercise(
      planA.id,
      planB.id,
    );

    // Definimos los datos deportivos de prueba.
    const setData = {
      session_uuid: randomUUID(),
      set_number: 1,
      weight_kg: 50,
      reps: 10,
      rpe: 7,
    };

    // Registramos una serie para cada usuario.
    await openExecution(sessionA, exerciseA, setData);
    await openExecution(sessionB, exerciseB, setData);
    const responseA = await authenticatedRequest(
      sessionA,
      "post",
      `/api/workout-exercises/${exerciseA.id}/sets`,
    ).send(setData);

    const responseB = await authenticatedRequest(
      sessionB,
      "post",
      `/api/workout-exercises/${exerciseB.id}/sets`,
    ).send(setData);

    assert.equal(responseA.status, 201);
    assert.equal(responseB.status, 201);

    const historyA = responseA.body.exerciseHistory;
    const historyB = responseB.body.exerciseHistory;

    // Recuperamos los identificadores de los entrenamientos del plan A.
    const workouts = await Workout.findAll({
      where: { plan_id: planA.id },
      attributes: ["id"],
    });

    const workoutIds = workouts.map((workout) => workout.id);

    // Recuperamos los identificadores de sus ejercicios programados.
    const workoutExercises = await WorkoutExercise.findAll({
      where: { workout_id: workoutIds },
      attributes: ["id"],
    });

    const workoutExerciseIds = workoutExercises.map((exercise) => exercise.id);

    await t.test("Permite eliminar un plan propio", async () => {
      const response = await authenticatedRequest(
        sessionA,
        "delete",
        `/api/plans/${planA.id}`,
      );

      assert.equal(response.status, 204);
    });

    await t.test("Elimina el plan de PostgreSQL", async () => {
      assert.equal(await TrainingPlan.findByPk(planA.id), null);
    });

    await t.test("Elimina todos sus entrenamientos", async () => {
      const remainingWorkouts = await Workout.count({
        where: { id: workoutIds },
      });

      assert.equal(remainingWorkouts, 0);
    });

    await t.test("Elimina todos sus ejercicios programados", async () => {
      const remainingExercises = await WorkoutExercise.count({
        where: { id: workoutExerciseIds },
      });

      assert.equal(remainingExercises, 0);
    });

    await t.test("Elimina los registros deportivos dependientes", async () => {
      assert.equal(await ExerciseHistory.findByPk(historyA.id), null);

      const remainingHistory = await ExerciseHistory.count({
        where: {
          workout_exercise_id: workoutExerciseIds,
        },
      });

      assert.equal(remainingHistory, 0);
    });

    await t.test(
      "Conserva el plan y los registros del otro usuario",
      async () => {
        assert.ok(await TrainingPlan.findByPk(planB.id));
        assert.ok(await WorkoutExercise.findByPk(exerciseB.id));
        assert.ok(await ExerciseHistory.findByPk(historyB.id));
      },
    );

    await t.test("Conserva los usuarios y el catálogo compartido", async () => {
      assert.ok(await User.findByPk(userA.id));
      assert.ok(await User.findByPk(userB.id));
      assert.ok(await Exercise.findByPk(exerciseId));
    });

    await t.test("El usuario conserva su sesión de autenticación", async () => {
      const response = await authenticatedRequest(
        sessionA,
        "get",
        "/api/auth/me",
      );

      assert.equal(response.status, 200);
      assert.equal(response.body.user.id, userA.id);
    });

    await t.test(
      "Permite generar un nuevo plan después de eliminar el anterior",
      async () => {
        const newPlan = await createTestPlan(sessionA);

        assert.notEqual(newPlan.id, planA.id);
        assert.equal(newPlan.user_id, userA.id);
        assert.equal(newPlan.status, "active");
      },
    );
  });
});
