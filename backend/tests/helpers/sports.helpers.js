// ======================================================
// BLOQUE 1: IMPORTACIONES
// ======================================================

// Importamos el hook de cierre de las pruebas.
import { after } from "node:test";

// Importamos las herramientas de comprobación.
import assert from "node:assert/strict";

// Importamos el generador de identificadores únicos.
import { randomUUID } from "node:crypto";

// Importamos Supertest para realizar peticiones HTTP.
import request from "supertest";

// Importamos la conexión a PostgreSQL.
import { sequelize } from "../../src/config/database.js";

// ======================================================
// BLOQUE 2: PROTECCIÓN DEL ENTORNO
// ======================================================

// Identificamos el servidor autorizado de desarrollo.
const DEVELOPMENT_HOST =
  "ep-noisy-butterfly-bgapsdet.c-9.eu-central-1.aws.neon.tech";

// Identificamos la base de datos autorizada.
const DEVELOPMENT_DATABASE = "trainflow";

// Recuperamos la URL de conexión configurada.
const databaseUrl = new URL(process.env.DATABASE_URL);

// En el ensayo aislado se verifica además la identidad del servidor antes de escribir.
if (process.env.TF023_DISPOSABLE) {
  const { verifyDisposable } = await import("./disposable.js");
  await verifyDisposable(sequelize);
} else if (
  databaseUrl.hostname !== DEVELOPMENT_HOST ||
  databaseUrl.pathname !== `/${DEVELOPMENT_DATABASE}` ||
  process.env.NODE_ENV === "production"
) {
  throw new Error(
    "Operación bloqueada: los tests solo pueden ejecutarse en development.",
  );
}

// Configuramos el entorno de ejecución de las pruebas.
process.env.NODE_ENV = "test";

// Importamos la aplicación después de validar el entorno.
const { default: app } = await import("../../src/app.js");

// Importamos los modelos necesarios para las pruebas deportivas.
const {
  User,
  UserSession,
  TrainingPlan,
  Workout,
  WorkoutExercise,
  Exercise,
  ExerciseHistory,
  ExerciseSessionNote,
  WorkoutSession,
} = await import("../../src/models/associations.js");

// Importamos las herramientas de autenticación.
const { hashPassword, AUTH_COOKIE_NAME, REFRESH_COOKIE_NAME } =
  await import("../../src/services/auth.service.js");

// Importamos el nombre de la cookie CSRF.
const { CSRF_COOKIE_NAME } =
  await import("../../src/middlewares/csrf.middleware.js");

// Cerramos la conexión al finalizar las pruebas.
after(async () => {
  await sequelize.close();
});

// ======================================================
// BLOQUE 3: USUARIOS TEMPORALES Y LIMPIEZA
// ======================================================

// Definimos una contraseña exclusiva para las pruebas.
const TEST_PASSWORD = "Prueba2026!";

// Creamos un usuario temporal con un identificador único.
async function createTestUser(role = "user") {
  const uniqueId = randomUUID().replace(/-/g, "").slice(0, 8);

  return await User.create({
    username: `Tst${uniqueId}`,
    email: `test-${uniqueId}@example.com`,
    password_hash: await hashPassword(TEST_PASSWORD),
    role,
    subscription_type: "free",
    is_active: true,
  });
}

// Eliminamos exclusivamente los datos del usuario temporal.
async function cleanupTestUser(userId) {
  await sequelize.transaction(async (transaction) => {
    // Recuperamos los planes pertenecientes al usuario temporal.
    const plans = await TrainingPlan.findAll({
      where: { user_id: userId },
      attributes: ["id"],
      transaction,
    });

    const planIds = plans.map((plan) => plan.id);

    if (planIds.length > 0) {
      // Recuperamos los entrenamientos de sus planes.
      const workouts = await Workout.findAll({
        where: { plan_id: planIds },
        attributes: ["id"],
        transaction,
      });

      const workoutIds = workouts.map((workout) => workout.id);

      if (workoutIds.length > 0) {
        // Recuperamos los ejercicios programados.
        const workoutExercises = await WorkoutExercise.findAll({
          where: { workout_id: workoutIds },
          attributes: ["id"],
          transaction,
        });

        const workoutExerciseIds = workoutExercises.map(
          (exercise) => exercise.id,
        );

        // Eliminamos los registros deportivos dependientes.
        if (workoutExerciseIds.length > 0) {
          await ExerciseSessionNote.destroy({ where: { workout_exercise_id: workoutExerciseIds }, transaction });
          await ExerciseHistory.destroy({
            where: {
              workout_exercise_id: workoutExerciseIds,
            },
            transaction,
          });
        }

        // Eliminamos los ejercicios programados.
        await WorkoutSession.destroy({ where: { plan_id: planIds }, transaction });
        await WorkoutExercise.destroy({
          where: { workout_id: workoutIds },
          transaction,
        });

        // Eliminamos los entrenamientos.
        await Workout.destroy({
          where: { plan_id: planIds },
          transaction,
        });
      }

      // Eliminamos los planes del usuario temporal.
      await TrainingPlan.destroy({
        where: { user_id: userId },
        transaction,
      });
    }

    // Eliminamos las sesiones de autenticación.
    await UserSession.destroy({
      where: { user_id: userId },
      transaction,
    });

    // Eliminamos finalmente el usuario temporal.
    await User.destroy({
      where: { id: userId },
      transaction,
    });
  });
}

// Ejecutamos una prueba con usuarios temporales
// e intentamos limpiar sus datos al finalizar.
async function withTestUsers(roles, callback) {
  const users = [];

  try {
    // Creamos los usuarios necesarios para la prueba.
    for (const role of roles) {
      users.push(await createTestUser(role));
    }

    // Ejecutamos la prueba con los usuarios creados.
    await callback(users);
  } finally {
    // Intentamos limpiar todos los usuarios, incluso si falla alguno.
    const results = await Promise.allSettled(
      users.map((user) => cleanupTestUser(user.id)),
    );

    const failures = results.filter((result) => result.status === "rejected");

    if (failures.length > 0) {
      throw new AggregateError(
        failures.map((failure) => failure.reason),
        "No se pudieron eliminar todos los datos temporales.",
      );
    }
  }
}

// ======================================================
// BLOQUE 4: AUTENTICACIÓN Y GESTIÓN DE COOKIES
// ======================================================

// Recuperamos una cookie concreta de la respuesta HTTP.
function getCookie(response, name) {
  const cookies = response.headers["set-cookie"] ?? [];

  const cookie = cookies.find((value) => value.startsWith(`${name}=`));

  assert.ok(cookie, `No se recibió la cookie ${name}`);

  return cookie.split(";")[0];
}

// Extraemos y decodificamos el valor de una cookie.
function getCookieValue(cookie) {
  return decodeURIComponent(cookie.slice(cookie.indexOf("=") + 1));
}

// Iniciamos una sesión real con el usuario temporal.
async function loginUser(user) {
  const response = await request(app).post("/api/auth/login").send({
    identifier: user.username,
    password: TEST_PASSWORD,
  });

  assert.equal(response.status, 200);

  // Recuperamos las cookies de autenticación y seguridad.
  const access = getCookie(response, AUTH_COOKIE_NAME);
  const refresh = getCookie(response, REFRESH_COOKIE_NAME);
  const csrf = getCookie(response, CSRF_COOKIE_NAME);

  // Devolvemos las credenciales necesarias para las pruebas HTTP.
  return {
    cookies: [access, refresh, csrf].join("; "),
    csrfToken: getCookieValue(csrf),
  };
}

// Construimos una petición autenticada con cabecera CSRF.
function authenticatedRequest(session, method, path) {
  return request(app)
    [method](path)
    .set("Cookie", session.cookies)
    .set("x-csrf-token", session.csrfToken);
}

// ======================================================
// BLOQUE 5: FUNCIONES AUXILIARES DEPORTIVAS
// ======================================================

// Definimos parámetros válidos para generar planes de prueba.
const PLAN_PARAMETERS = {
  gender: "male",
  goal: "strength",
  days_per_cycle: 3,
  session_minutes: 60,
};

// Creamos un plan mediante una petición autenticada.
async function createTestPlan(session) {
  const response = await authenticatedRequest(
    session,
    "post",
    "/api/plans",
  ).send(PLAN_PARAMETERS);

  assert.equal(response.status, 201);
  assert.ok(response.body.plan.id);

  return response.body.plan;
}

// Recuperamos un entrenamiento y uno de sus ejercicios programados.
async function getTestWorkout(planId) {
  const workout = await Workout.findOne({
    where: { plan_id: planId },
    order: [["day_number", "ASC"]],
  });

  assert.ok(workout);

  const workoutExercise = await WorkoutExercise.findOne({
    where: { workout_id: workout.id },
    order: [["exercise_order", "ASC"]],
  });

  assert.ok(workoutExercise);

  return { workout, workoutExercise };
}

// Buscamos un ejercicio de peso y repeticiones
// que esté programado en los dos planes.
async function getSharedTestExercise(planAId, planBId) {
  const workoutsA = await Workout.findAll({
    where: { plan_id: planAId, day_number: 1 },
    attributes: ["id"],
  });

  const workoutsB = await Workout.findAll({
    where: { plan_id: planBId, day_number: 1 },
    attributes: ["id"],
  });

  const exercisesA = await WorkoutExercise.findAll({
    where: {
      workout_id: workoutsA.map((workout) => workout.id),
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

  const exercisesB = await WorkoutExercise.findAll({
    where: {
      workout_id: workoutsB.map((workout) => workout.id),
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

  // Buscamos una coincidencia por identificador del catálogo.
  for (const exerciseA of exercisesA) {
    const exerciseB = exercisesB.find(
      (exercise) => exercise.exercise_id === exerciseA.exercise_id,
    );

    if (exerciseB) {
      return {
        exerciseA,
        exerciseB,
        exerciseId: exerciseA.exercise_id,
      };
    }
  }

  throw new Error(
    "Los planes de prueba no contienen un ejercicio compatible en común.",
  );
}

// ======================================================
// BLOQUE 6: EXPORTACIONES
// ======================================================

// Exportamos la infraestructura compartida de pruebas deportivas.
async function openExecution(session, exercise, data) {
  const result = await authenticatedRequest(session, "post",
    `/api/workouts/${exercise.workout_id}/sessions`).send({ session_uuid: data.session_uuid });
  assert.equal(result.status, 201);
  assert.equal(result.body.sessionUuid, data.session_uuid);
  return result.body.workoutSessionId;
}

export {
  openExecution,
  app,
  sequelize,
  User,
  UserSession,
  TrainingPlan,
  Workout,
  WorkoutExercise,
  Exercise,
  ExerciseHistory,
  ExerciseSessionNote,
  WorkoutSession,
  withTestUsers,
  loginUser,
  authenticatedRequest,
  PLAN_PARAMETERS,
  createTestPlan,
  getTestWorkout,
  getSharedTestExercise,
};
