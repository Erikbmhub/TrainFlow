// ======================================================
// BLOQUE 1: IMPORTACIONES
// ======================================================

// Importamos la conexión a PostgreSQL.
import { sequelize } from "../config/database.js";
import { SportError } from "../errors/sport-error.ts";
import { activePlanExists, rethrowPlanConflict } from "./plan-errors.ts";

// Importamos los modelos y sus asociaciones.
import {
  User,
  TrainingPlan,
  Workout,
  Exercise,
  WorkoutExercise,
} from "../models/associations.js";

// Importamos las cuatro plantillas de fuerza.
import strengthTemplates from "../data/templates/strength-templates.js";

// Importamos las cuatro plantillas híbridas.
import hybridTemplates from "../data/templates/hybrid-templates.js";

// Unificamos las ocho plantillas en un único array.
import { TemplateError, buildWorkouts, validFrequency } from "../training-engine/templates.ts";

const templates = [...strengthTemplates, ...hybridTemplates];

// ======================================================
// BLOQUE 2: VALIDACIÓN DE LOS PARÁMETROS
// ======================================================

// Comprobamos que los parámetros del plan sean válidos.
const validateParameters = (parameters) => {
  // Desestructuramos los parámetros recibidos.
  const { gender, goal, days_per_cycle, session_minutes } = parameters;

  // Validamos el sexo seleccionado.
  if (!["male", "female"].includes(gender)) {
    throw new Error("Sexo no válido.");
  }

  // Validamos la modalidad de entrenamiento.
  if (!["strength", "hybrid"].includes(goal)) {
    throw new Error("Modalidad de entrenamiento no válida.");
  }

  // Validamos el número de sesiones.
  if (!validFrequency(parameters.level, days_per_cycle)) {
    throw new Error("Nivel o frecuencia incompatible.");
  }

  // Validamos la duración de las sesiones.
  if (![60, 90].includes(session_minutes)) {
    throw new Error("La duración debe ser de 60 o 90 minutos.");
  }
};
// ======================================================
// BLOQUE 3: SELECCIÓN DE LA PLANTILLA
// ======================================================

// Buscamos la plantilla correspondiente a los parámetros.
const findTemplate = (parameters) => {
  // Extraemos los parámetros necesarios para la búsqueda.
  const { goal, days_per_cycle, session_minutes } = parameters;

  // Buscamos la plantilla que cumple las tres condiciones.
  const template = templates.find((template) => {
    return (
      template.goal === goal &&
      template.days_per_cycle === days_per_cycle &&
      template.session_minutes === session_minutes
    );
  });

  // Comprobamos si existe una plantilla compatible.
  if (!template) {
    throw new Error("No se ha encontrado una plantilla compatible.");
  }

  // Devolvemos la plantilla seleccionada.
  return template;
};

// ======================================================
// BLOQUE 4: RECUPERACIÓN DEL CATÁLOGO DE EJERCICIOS
// ======================================================

// Recuperamos los ejercicios disponibles en PostgreSQL.
const getExercises = async (level) => {
  // Consultamos todos los ejercicios mediante Sequelize.
  const exercises = await Exercise.findAll({
    where: level ? { automatic: true } : { legacy: true },
    raw: true,
    order: [["name", "ASC"]],
  });

  // Comprobamos que el catálogo contiene ejercicios.
  if (exercises.length === 0) {
    throw new TemplateError("El catálogo de ejercicios está vacío.");
  }

  // Devolvemos el array de ejercicios.
  return exercises;
};
// ======================================================
// BLOQUE 5: ALGORITMO DE SELECCIÓN DE EJERCICIOS
// ======================================================

// 5.1. Filtramos los ejercicios compatibles con cada slot.
const getCompatibleExercises = (exercises, slot) => {
  return exercises.filter((exercise) => {
    return (
      // Comprobamos la categoría deportiva.
      exercise.category === slot.category &&
      // Comprobamos el tipo de registro.
      exercise.tracking_type === slot.tracking_type &&
      // Comprobamos el patrón de movimiento si está definido.
      (!slot.movement_type || exercise.movement_type === slot.movement_type) &&
      // Comprobamos el músculo principal si está definido.
      (!slot.primary_muscle ||
        exercise.primary_muscle === slot.primary_muscle) &&
      // Comprobamos los nombres permitidos si están definidos.
      (!slot.allowed_names || slot.allowed_names.includes(exercise.name))
    );
  });
};
// 5.2. Definimos las preferencias de selección deportiva.
const exercisePriorities = {
  // Empuje horizontal.
  horizontal_push: [
    "Press de banca con mancuernas",
    "Press de banca con barra",
    "Press inclinado con mancuernas",
  ],

  // Tracción horizontal.
  horizontal_pull: [
    "Remo sentado en polea",
    "Remo con mancuerna a una mano",
    "Remo inclinado con barra",
  ],

  // Empuje vertical.
  vertical_push: [
    "Press de hombros en máquina",
    "Press sentado con mancuernas",
  ],

  // Tracción vertical.
  vertical_pull: [
    "Jalón al pecho con agarre neutro",
    "Jalón al pecho con agarre amplio",
  ],

  // Movimientos dominantes de rodilla.
  squat: ["Sentadilla goblet", "Prensa de piernas"],

  // Saltos y potencia.
  jump: ["Sentadilla con salto", "Salto horizontal", "Salto al cajón"],

  // Acondicionamiento cardiovascular.
  locomotion: ["Carrera en cinta", "Carrera al aire libre"],
};
// Ordenamos los ejercicios según las preferencias deportivas.
const prioritizeExercises = (exercises, slot) => {
  // Recuperamos las prioridades del patrón de movimiento.
  const priorities = exercisePriorities[slot.movement_type] ?? [];

  // Obtenemos la posición de cada ejercicio en las prioridades.
  const getPriority = (exercise) => {
    const index = priorities.indexOf(exercise.name);

    // Si no tiene prioridad definida, lo situamos al final.
    return index === -1 ? priorities.length : index;
  };

  // Creamos una copia y ordenamos los ejercicios.
  return [...exercises].sort((a, b) => {
    return getPriority(a) - getPriority(b);
  });
};
// 5.3. Seleccionamos un ejercicio compatible sin duplicados.
const selectExercise = (exercises, slot, usedExercises) => {
  // Recuperamos los ejercicios compatibles con el slot.
  const compatibleExercises = getCompatibleExercises(exercises, slot);

  // Excluimos los ejercicios utilizados en la sesión.
  const availableExercises = compatibleExercises.filter((exercise) => {
    return !usedExercises.has(exercise.id);
  });

  // Ordenamos los ejercicios disponibles por prioridad.
  const prioritizedExercises = prioritizeExercises(availableExercises, slot);

  // Comprobamos que exista algún ejercicio disponible.
  if (prioritizedExercises.length === 0) {
    throw new Error("No se ha encontrado un ejercicio compatible disponible.");
  }

  // Seleccionamos el ejercicio con mayor prioridad.
  const selectedExercise = prioritizedExercises[0];

  // Registramos el ejercicio como utilizado.
  usedExercises.add(selectedExercise.id);

  // Devolvemos el ejercicio seleccionado.
  return selectedExercise;
};
// ======================================================
// BLOQUE 6: CONSTRUCCIÓN DEL ENTRENAMIENTO
// ======================================================

// 6.1. Generamos una sesión completa de entrenamiento.
const generateWorkout = (workout, exercises) => {
  // Registramos los identificadores de los ejercicios utilizados.
  const usedExercises = new Set();

  // Almacenamos los ejercicios seleccionados para la sesión.
  const workoutExercises = [];

  // Inicializamos el orden de los ejercicios.
  let exerciseOrder = 1;

  // Recorremos los bloques de la sesión.
  for (const block of workout.blocks) {
    // Recorremos los slots de cada bloque.
    for (const slot of block.slots) {
      // Seleccionamos un ejercicio compatible.
      const selectedExercise = selectExercise(exercises, slot, usedExercises);

      // Construimos el objeto que guardaremos en PostgreSQL.
      workoutExercises.push({
        exercise_id: selectedExercise.id,
        exercise_order: exerciseOrder,
        block_type: block.block_type,
        sets: slot.sets,
        reps: slot.reps ?? null,
        rest_seconds: slot.rest_seconds ?? null,
        duration_seconds: slot.duration_seconds ?? null,
        distance_meters: slot.distance_meters ?? null,
        target_rpe: slot.target_rpe ?? null,
        notes: slot.notes ?? null,
      });

      // Incrementamos el orden para el siguiente ejercicio.
      exerciseOrder++;
    }
  }

  // Devolvemos la sesión con todos sus ejercicios.
  return {
    name: workout.name,
    day_number: workout.day_number,
    estimated_minutes: workout.estimated_minutes,
    workoutExercises,
  };
};
// 6.2. Generamos el plan completo de entrenamiento.
const generatePlan = async (parameters) => {
  try {
    // Validamos los parámetros del usuario.
    validateParameters(parameters);

    // Recuperamos la plantilla correspondiente.
    const template = parameters.level ? null : findTemplate(parameters);

    // Recuperamos el catálogo de PostgreSQL.
    const exercises = await getExercises(parameters.level);

    // Generamos todas las sesiones del plan.
    const workouts = parameters.level ? buildWorkouts(parameters, exercises) : template.workouts.map((workout) => {
      return generateWorkout(workout, exercises);
    });

    // Devolvemos el plan generado.
    return {
      name: parameters.goal === "strength" ? "Plan de fuerza" : "Plan híbrido",
      level: parameters.level ?? null,
      gender: parameters.gender,
      goal: parameters.goal,
      days_per_cycle: parameters.days_per_cycle,
      session_minutes: parameters.session_minutes,
      status: "active",
      workouts,
    };
  } catch (error) {
    if (error instanceof TemplateError) {
      throw new SportError("TEMPLATE_INCOMPATIBLE", error.message);
    }
    throw error;
  }
};
// ======================================================
// BLOQUE 7: PERSISTENCIA DEL PLAN EN POSTGRESQL
// ======================================================

// Guardamos el plan generado y sus registros asociados para el usuario.
const savePlan = async (generatedPlan, userId) => {
  // Comprobamos que se haya recibido el identificador del propietario.
  if (!userId) {
    throw new Error("El propietario es obligatorio.");
  }

  // Guardamos todos los registros dentro de una transacción.
  return await sequelize.transaction(async (transaction) => {
    // Bloqueamos el usuario para coordinar sus operaciones deportivas.
    const user = await User.findByPk(userId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    // Comprobamos que el propietario existe.
    if (!user) {
      throw new Error("Usuario no encontrado.");
    }

    // Comprobamos si el usuario tiene un plan activo.
    const activePlan = await TrainingPlan.findOne({
      where: {
        user_id: userId,
        status: "active",
      },
      transaction,
    });

    if (activePlan) {
      throw activePlanExists();
    }

    // Creamos el plan de entrenamiento asociado al usuario.
    const plan = await TrainingPlan.create(
      {
        user_id: userId,
        name: generatedPlan.name,
        level: generatedPlan.level,
        gender: generatedPlan.gender,
        goal: generatedPlan.goal,
        days_per_cycle: generatedPlan.days_per_cycle,
        session_minutes: generatedPlan.session_minutes,
        status: generatedPlan.status,
      },
      { transaction },
    );

    // Recorremos los entrenamientos del plan generado.
    for (const workout of generatedPlan.workouts) {
      // Creamos el entrenamiento asociado al plan.
      const savedWorkout = await Workout.create(
        {
          plan_id: plan.id,
          name: workout.name,
          day_number: workout.day_number,
          estimated_minutes: workout.estimated_minutes,
        },
        { transaction },
      );

      // Asociamos cada ejercicio programado al entrenamiento creado.
      const workoutExercises = workout.workoutExercises.map((exercise) => {
        return {
          ...exercise,
          workout_id: savedWorkout.id,
        };
      });

      // Guardamos todos los ejercicios programados del entrenamiento.
      await WorkoutExercise.bulkCreate(workoutExercises, {
        transaction,
      });
    }

    // Devolvemos el plan creado.
    // Sequelize confirmará la transacción al terminar esta función.
    return plan;
  }).catch(rethrowPlanConflict);
};
// ======================================================
// BLOQUE 8: FUNCIÓN PRINCIPAL Y EXPORTACIÓN DEL SERVICIO
// ======================================================

// Generamos y guardamos un plan para el usuario autenticado.
const createTrainingPlan = async (parameters, userId) => {
  // Comprobamos que exista un propietario.
  if (!userId) {
    throw new Error("El propietario del plan es obligatorio.");
  }

  // Generamos el plan completo.
  const generatedPlan = await generatePlan(parameters);

  // Guardamos el plan asociado a su propietario.
  const savedPlan = await savePlan(generatedPlan, userId);

  return savedPlan;
};

// Exportamos la función principal del servicio.
export { createTrainingPlan };
