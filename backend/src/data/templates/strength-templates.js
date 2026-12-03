// Reglas comunes de los bloques de entrenamiento de fuerza.
const strengthRules = {
  power: {
    sets: 2,
    reps: 4,
    rest_seconds: 90,
    target_rpe: 6,
  },

  main: {
    sets: 3,
    reps: 6,
    rest_seconds: 120,
    target_rpe: 7,
  },

  accessory: {
    sets: 3,
    reps: 12,
    rest_seconds: 60,
    target_rpe: 8,
  },

  mobility: {
    sets: 1,
    reps: 10,
  },

  flexibility: {
    sets: 2,
    duration_seconds: 30,
  },
};
// Requisitos de selección de ejercicios.
const exerciseSlots = {
  // Movilidad.
  hipMobility: {
    category: "mobility",
    primary_muscle: "abductors",
    tracking_type: "reps",
  },

  shoulderMobility: {
    category: "mobility",
    primary_muscle: "shoulders",
    tracking_type: "reps",
  },

  ankleMobility: {
    category: "mobility",
    primary_muscle: "calves",
    tracking_type: "reps",
  },

  backMobility: {
    category: "mobility",
    primary_muscle: "lower-back",
    tracking_type: "reps",
  },

  // Potencia.
  jump: {
    category: "power",
    movement_type: "jump",
    tracking_type: "reps",
  },

  throw: {
    category: "power",
    movement_type: "throw",
    tracking_type: "weight_reps",
  },

  swing: {
    category: "power",
    movement_type: "hinge",
    tracking_type: "weight_reps",
  },

  // Fuerza del tren inferior.
  squat: {
    category: "strength",
    movement_type: "squat",
    tracking_type: "weight_reps",
  },

  lunge: {
    category: "strength",
    movement_type: "lunge",
    tracking_type: "weight_reps",
  },

  hamstringHinge: {
    category: "strength",
    primary_muscle: "hamstrings",
    movement_type: "hinge",
    tracking_type: "weight_reps",
  },

  gluteHinge: {
    category: "strength",
    primary_muscle: "glutes",
    movement_type: "hinge",
    tracking_type: "weight_reps",
  },

  hamstrings: {
    category: "strength",
    primary_muscle: "hamstrings",
    movement_type: "isolation",
    tracking_type: "weight_reps",
  },

  quadriceps: {
    category: "strength",
    primary_muscle: "quadriceps",
    movement_type: "isolation",
    tracking_type: "weight_reps",
  },

  glutes: {
    category: "strength",
    primary_muscle: "glutes",
    movement_type: "isolation",
    tracking_type: "weight_reps",
  },

  calves: {
    category: "strength",
    primary_muscle: "calves",
    tracking_type: "weight_reps",
  },

  // Fuerza del tren superior.
  horizontalPush: {
    category: "strength",
    movement_type: "horizontal_push",
    tracking_type: "weight_reps",
  },

  horizontalPull: {
    category: "strength",
    movement_type: "horizontal_pull",
    tracking_type: "weight_reps",
  },

  verticalPush: {
    category: "strength",
    movement_type: "vertical_push",
    tracking_type: "weight_reps",
  },

  verticalPull: {
    category: "strength",
    movement_type: "vertical_pull",
    tracking_type: "weight_reps",
  },

  shoulders: {
    category: "strength",
    primary_muscle: "shoulders",
    movement_type: "isolation",
    tracking_type: "weight_reps",
  },

  chest: {
    category: "strength",
    primary_muscle: "chest",
    movement_type: "isolation",
    tracking_type: "weight_reps",
  },

  biceps: {
    category: "strength",
    primary_muscle: "biceps",
    movement_type: "isolation",
    tracking_type: "weight_reps",
  },

  triceps: {
    category: "strength",
    primary_muscle: "triceps",
    movement_type: "isolation",
    tracking_type: "weight_reps",
  },

  // Trabajo de core.
  plank: {
    category: "strength",
    movement_type: "isometric",
    primary_muscle: "abdominals",
    tracking_type: "time",
  },

  antiRotation: {
    category: "strength",
    movement_type: "anti_rotation",
    tracking_type: "weight_reps",
  },

  // Flexibilidad.
  stretchQuadriceps: {
    category: "flexibility",
    primary_muscle: "quadriceps",
    tracking_type: "time",
  },

  stretchHamstrings: {
    category: "flexibility",
    primary_muscle: "hamstrings",
    tracking_type: "time",
  },

  stretchChest: {
    category: "flexibility",
    primary_muscle: "chest",
    tracking_type: "time",
  },

  stretchHip: {
    category: "flexibility",
    primary_muscle: "hip_flexors",
    tracking_type: "time",
  },

  stretchCalves: {
    category: "flexibility",
    primary_muscle: "calves",
    tracking_type: "time",
  },
};
// Configuraciones deportivas de las sesiones de fuerza.
const strengthWorkouts = {
  lowerBodyA: {
    name: "Tren inferior A",
    mobility: ["hipMobility", "ankleMobility"],
    power: ["jump"],
    main: ["squat", "hamstringHinge", "lunge"],
    accessory: ["hamstrings", "calves"],
    extraAccessory: ["glutes"],
    cooldown: ["stretchQuadriceps", "stretchHamstrings"],
  },

  upperBodyA: {
    name: "Tren superior A",
    mobility: ["shoulderMobility", "backMobility"],
    power: ["throw"],
    main: ["horizontalPush", "horizontalPull", "verticalPull"],
    accessory: ["shoulders", "triceps"],
    extraAccessory: ["biceps"],
    cooldown: ["stretchChest"],
  },

  fullBody: {
    name: "Full Body",
    mobility: ["hipMobility", "shoulderMobility"],
    power: ["jump"],
    main: ["squat", "horizontalPush", "horizontalPull"],
    accessory: ["hamstrings", "plank"],
    extraAccessory: ["verticalPull"],
    cooldown: ["stretchQuadriceps", "stretchChest"],
  },

  upperBodyB: {
    name: "Tren superior B",
    mobility: ["shoulderMobility", "backMobility"],
    power: ["throw"],
    main: ["verticalPush", "verticalPull", "horizontalPush"],
    accessory: ["biceps", "shoulders"],
    extraAccessory: ["horizontalPull"],
    cooldown: ["stretchChest"],
  },

  lowerBodyB: {
    name: "Tren inferior B",
    mobility: ["hipMobility", "backMobility"],
    power: ["swing"],
    main: ["gluteHinge", "hamstringHinge", "squat"],
    accessory: ["quadriceps", "calves"],
    extraAccessory: ["antiRotation"],
    cooldown: ["stretchHip", "stretchCalves"],
  },
};
// Construimos los slots aplicando las reglas del bloque.
const createSlots = (slotNames, rules) => {
  return slotNames.map((slotName) => {
    return {
      ...exerciseSlots[slotName],
      ...rules,
    };
  });
};

// Construimos los slots complementarios.
const createAccessorySlots = (slotNames) => {
  return slotNames.map((slotName) => {
    // La plancha se registra mediante tiempo, no repeticiones.
    if (slotName === "plank") {
      return {
        ...exerciseSlots[slotName],
        sets: 3,
        duration_seconds: 30,
        rest_seconds: 45,
        target_rpe: 7,
      };
    }

    return {
      ...exerciseSlots[slotName],
      ...strengthRules.accessory,
    };
  });
};

// Construimos una sesión según su duración.
const createWorkout = (workout, dayNumber, minutes) => {
  // Identificamos si estamos generando una sesión larga.
  const isLongSession = minutes === 90;

  // Adaptamos los ejercicios complementarios a la duración.
  const accessorySlots = isLongSession
    ? [...workout.accessory, ...workout.extraAccessory]
    : [...workout.accessory];

  return {
    name: workout.name,
    day_number: dayNumber,
    estimated_minutes: minutes,

    blocks: [
      // BLOQUE 1: Calentamiento y movilidad.
      {
        block_type: "warmup",
        estimated_minutes: isLongSession ? 10 : 8,

        slots: [
          {
            category: "cardio",
            tracking_type: "distance_time",
            sets: 1,
            duration_seconds: isLongSession ? 420 : 300,
            target_rpe: 3,
          },

          ...createSlots(
            isLongSession ? workout.mobility : workout.mobility.slice(0, 1),
            strengthRules.mobility,
          ),
        ],
      },

      // BLOQUE 2: Potencia y pliometría.
      {
        block_type: "power",
        estimated_minutes: isLongSession ? 10 : 7,

        slots: createSlots(workout.power, {
          ...strengthRules.power,
          sets: isLongSession ? 3 : 2,
          rest_seconds: isLongSession ? 120 : 90,
        }),
      },

      // BLOQUE 3: Fuerza principal.
      {
        block_type: "main",
        estimated_minutes: isLongSession ? 40 : 25,

        slots: createSlots(workout.main, {
          ...strengthRules.main,
          sets: isLongSession ? 4 : 3,
          rest_seconds: isLongSession ? 180 : 120,
        }),
      },

      // BLOQUE 4: Fuerza complementaria y core.
      {
        block_type: "accessory",
        estimated_minutes: isLongSession ? 22 : 15,

        slots: createAccessorySlots(accessorySlots),
      },

      // BLOQUE 5: Vuelta a la calma.
      {
        block_type: "cooldown",
        estimated_minutes: isLongSession ? 8 : 5,

        slots: createSlots(workout.cooldown, strengthRules.flexibility),
      },
    ],
  };
};
// Construimos una plantilla completa de fuerza.
const createTemplate = (workoutNames, minutes) => {
  return {
    goal: "strength",
    days_per_cycle: workoutNames.length,
    session_minutes: minutes,

    workouts: workoutNames.map((workoutName, index) => {
      return createWorkout(strengthWorkouts[workoutName], index + 1, minutes);
    }),
  };
};

// Distribución del ciclo de tres días.
const strength3Days = ["lowerBodyA", "upperBodyA", "fullBody"];

// Distribución del ciclo de cuatro días.
const strength4Days = ["upperBodyA", "lowerBodyA", "upperBodyB", "lowerBodyB"];

// Generamos las cuatro plantillas de fuerza.
const strengthTemplates = [
  createTemplate(strength3Days, 60),
  createTemplate(strength3Days, 90),
  createTemplate(strength4Days, 60),
  createTemplate(strength4Days, 90),
];

// Exportamos las plantillas de fuerza.
export default strengthTemplates;
