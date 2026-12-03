// ======================================================
// BLOQUE 1: REGLAS DEPORTIVAS COMUNES
// ======================================================

// Definimos las series, repeticiones, descansos y RPE
// según el tipo de ejercicio del entrenamiento híbrido.
const hybridRules = {
  // Potencia: priorizamos la explosividad y la calidad técnica.
  power: {
    sets: 2,
    reps: 4,
    rest_seconds: 90,
    target_rpe: 6,
  },

  // Fuerza principal: ejercicios multiarticulares.
  main: {
    sets: 3,
    reps: 6,
    rest_seconds: 120,
    target_rpe: 7,
  },

  // Fuerza complementaria: menor volumen que en fuerza pura.
  accessory: {
    sets: 2,
    reps: 12,
    rest_seconds: 60,
    target_rpe: 7,
  },

  // Agilidad: coordinación y rapidez de movimiento.
  agility: {
    sets: 2,
    reps: 5,
    rest_seconds: 60,
    target_rpe: 6,
  },

  // Movilidad: preparación muscular y articular.
  mobility: {
    sets: 1,
    reps: 10,
  },

  // Flexibilidad: estiramientos para la vuelta a la calma.
  flexibility: {
    sets: 2,
    duration_seconds: 30,
  },
};
// ======================================================
// BLOQUE 2: REQUISITOS DE SELECCIÓN DE EJERCICIOS
// ======================================================

// Función reutilizable para construir los filtros de un slot.
const createSlot = (
  category,
  trackingType,
  movementType,
  primaryMuscle
) => {
  // Devolvemos un objeto con los requisitos del ejercicio.
  return {
    // Campos obligatorios para la selección.
    category,
    tracking_type: trackingType,

    // Añadimos el patrón de movimiento si está definido.
    ...(movementType && {
      movement_type: movementType,
    }),

    // Añadimos el músculo principal si está definido.
    ...(primaryMuscle && {
      primary_muscle: primaryMuscle,
    }),
  };
};

// Definimos los requisitos reutilizables de cada ejercicio.
const exerciseSlots = {
  // --------------------------------------------------
  // MOVILIDAD ARTICULAR
  // --------------------------------------------------

  // Movilidad de cadera.
  hipMobility: createSlot(
    "mobility", "reps", "mobility", "abductors"
  ),

  // Movilidad de hombros.
  shoulderMobility: createSlot(
    "mobility", "reps", "mobility", "shoulders"
  ),

  // Movilidad de tobillos.
  ankleMobility: createSlot(
    "mobility", "reps", "mobility", "calves"
  ),

  // Movilidad de espalda.
  backMobility: createSlot(
    "mobility", "reps", "mobility", "lower-back"
  ),

  // --------------------------------------------------
  // POTENCIA Y PLIOMETRÍA
  // --------------------------------------------------

  // Saltos y movimientos explosivos.
  jump: createSlot(
    "power", "reps", "jump"
  ),

  // Lanzamientos de balón medicinal.
  throw: createSlot(
    "power", "weight_reps", "throw"
  ),

  // Movimientos explosivos de bisagra de cadera.
  swing: createSlot(
    "power", "weight_reps", "hinge"
  ),

  // --------------------------------------------------
  // AGILIDAD Y COORDINACIÓN
  // --------------------------------------------------

  // Saltos laterales registrados mediante repeticiones.
  lateralJumps: createSlot(
    "agility", "reps", "jump"
  ),

  // Skipping registrado mediante tiempo.
  skipping: createSlot(
    "agility", "time", "locomotion"
  ),

  // Desplazamientos laterales registrados mediante tiempo.
  lateralShuffle: createSlot(
    "agility", "time", "jump"
  ),

  // --------------------------------------------------
  // FUERZA DEL TREN SUPERIOR
  // --------------------------------------------------

  // Empuje horizontal: ejercicios de pecho.
  horizontalPush: createSlot(
    "strength", "weight_reps", "horizontal_push"
  ),

  // Tracción horizontal: ejercicios de remo.
  horizontalPull: createSlot(
    "strength", "weight_reps", "horizontal_pull"
  ),

  // Empuje vertical: press de hombros.
  verticalPush: createSlot(
    "strength", "weight_reps", "vertical_push"
  ),

  // Tracción vertical: jalones.
  verticalPull: createSlot(
    "strength", "weight_reps", "vertical_pull"
  ),

  // Ejercicios complementarios de hombros.
  shoulders: createSlot(
    "strength", "weight_reps", "isolation", "shoulders"
  ),

  // --------------------------------------------------
  // FUERZA DEL TREN INFERIOR
  // --------------------------------------------------

  // Movimientos dominantes de rodilla.
  squat: createSlot(
    "strength", "weight_reps", "squat"
  ),

  // Ejercicios unilaterales de piernas.
  lunge: createSlot(
    "strength", "weight_reps", "lunge"
  ),

  // Bisagra de cadera con énfasis en isquiotibiales.
  hamstringHinge: createSlot(
    "strength", "weight_reps", "hinge", "hamstrings"
  ),

  // Bisagra de cadera con énfasis en glúteos.
  gluteHinge: createSlot(
    "strength", "weight_reps", "hinge", "glutes"
  ),

  // Ejercicios complementarios de gemelos.
  calves: createSlot(
    "strength", "weight_reps", "isolation", "calves"
  ),

  // --------------------------------------------------
  // CORE Y ESTABILIDAD ABDOMINAL
  // --------------------------------------------------

  // Trabajo isométrico registrado mediante tiempo.
  plank: createSlot(
    "strength", "time", "isometric", "abdominals"
  ),

  // Flexión abdominal registrada mediante repeticiones.
  crunch: createSlot(
    "strength", "weight_reps", "isolation", "abdominals"
  ),

  // Trabajo de estabilidad y antirrotación.
  antiRotation: createSlot(
    "strength", "weight_reps", "anti_rotation"
  ),

  // --------------------------------------------------
  // FLEXIBILIDAD Y VUELTA A LA CALMA
  // --------------------------------------------------

  // Estiramiento de pectorales.
  stretchChest: createSlot(
    "flexibility", "time", "stretch", "chest"
  ),

  // Estiramiento de cuádriceps.
  stretchQuadriceps: createSlot(
    "flexibility", "time", "stretch", "quadriceps"
  ),

  // Estiramiento de isquiotibiales.
  stretchHamstrings: createSlot(
    "flexibility", "time", "stretch", "hamstrings"
  ),

  // Estiramiento de flexores de cadera.
  stretchHip: createSlot(
    "flexibility", "time", "stretch", "hip_flexors"
  ),

  // Estiramiento de gemelos.
  stretchCalves: createSlot(
    "flexibility", "time", "stretch", "calves"
  ),

  // --------------------------------------------------
  // ENTRENAMIENTO CARDIOVASCULAR
  // --------------------------------------------------

  // Limitamos los ejercicios cardiovasculares del calentamiento.
  warmupCardio: {
    ...createSlot("cardio", "distance_time"),

    // Lista de ejercicios permitidos para este slot.
    allowed_names: [
      "Bicicleta estática",
      "Caminata en cinta con inclinación",
      "Remo ergómetro",
    ],
  },

  // Limitamos la selección a ejercicios específicos de carrera.
  running: {
    ...createSlot("cardio", "distance_time", "locomotion"),

    // Evitamos seleccionar bicicleta, remo u otros ejercicios.
    allowed_names: [
      "Carrera en cinta",
      "Carrera al aire libre",
    ],
  },
};
// ======================================================
// BLOQUE 3: CONFIGURACIONES DE LAS SESIONES HÍBRIDAS
// ======================================================

// Definimos cinco sesiones reutilizables para construir
// las diferentes plantillas de entrenamiento híbrido.
const hybridWorkouts = {
  // --------------------------------------------------
  // SESIÓN 1: TREN SUPERIOR
  // --------------------------------------------------

  upperBody: {
    name: "Tren superior",

    // Movilidad y preparación articular.
    mobility: ["shoulderMobility", "backMobility"],

    // Potencia del tren superior.
    power: ["throw"],

    // Ejercicios principales de fuerza.
    main: ["horizontalPush", "horizontalPull", "verticalPush"],

    // Trabajo complementario y abdominal.
    accessory: ["verticalPull", "plank"],

    // Ejercicios adicionales para sesiones de 90 minutos.
    extraAccessory: ["shoulders"],

    // Acondicionamiento cardiovascular.
    conditioning: ["running"],

    // Estiramientos finales.
    cooldown: ["stretchChest"],

    // Orden: calentamiento, potencia, principal,
    // complementarios, cardiovascular y vuelta a la calma.
    minutes60: [8, 7, 25, 10, 5, 5],
    minutes90: [10, 10, 35, 15, 12, 8],
  },

  // --------------------------------------------------
  // SESIÓN 2: TREN INFERIOR
  // --------------------------------------------------

  lowerBody: {
    name: "Tren inferior",

    // Preparación de cadera y tobillos.
    mobility: ["hipMobility", "ankleMobility"],

    // Trabajo pliométrico.
    power: ["jump"],

    // Fuerza principal de piernas.
    main: ["squat", "hamstringHinge", "lunge"],

    // Trabajo complementario de gemelos y core.
    accessory: ["calves", "antiRotation"],

    // Trabajo adicional de glúteos en sesiones largas.
    extraAccessory: ["gluteHinge"],

    // Acondicionamiento cardiovascular.
    conditioning: ["running"],

    // Flexibilidad del tren inferior.
    cooldown: ["stretchQuadriceps", "stretchHamstrings"],

    // Distribución de minutos por bloque.
    minutes60: [8, 7, 25, 10, 5, 5],
    minutes90: [10, 10, 35, 15, 12, 8],
  },

  // --------------------------------------------------
  // SESIÓN 3: CARRERA, AGILIDAD Y CORE
  // --------------------------------------------------

  runningAgilityCore: {
    name: "Carrera + agilidad + core",

    // Preparación articular para la carrera.
    mobility: ["hipMobility", "ankleMobility"],

    // Técnica, coordinación y agilidad.
    power: ["skipping", "lateralJumps"],

    // No incluimos fuerza principal en esta sesión.
    main: [],

    // Estabilidad abdominal.
    accessory: ["plank", "antiRotation"],

    // Trabajo abdominal adicional en sesiones largas.
    extraAccessory: ["crunch"],

    // Trabajo principal de resistencia cardiovascular.
    conditioning: ["running"],

    // Estiramientos posteriores a la carrera.
    cooldown: ["stretchCalves", "stretchHip"],

    // El bloque principal de fuerza tiene cero minutos.
    minutes60: [8, 7, 0, 10, 30, 5],
    minutes90: [10, 10, 0, 17, 45, 8],
  },

  // --------------------------------------------------
  // SESIÓN 4: CARRERA Y CORE
  // --------------------------------------------------

  runningCore: {
    name: "Carrera + core",

    // Preparación de tobillos y cadera.
    mobility: ["ankleMobility", "hipMobility"],

    // No incluimos potencia ni fuerza principal.
    power: [],
    main: [],

    // Trabajo abdominal y estabilidad.
    accessory: ["plank", "crunch"],

    // Antirrotación en sesiones de 90 minutos.
    extraAccessory: ["antiRotation"],

    // Resistencia cardiovascular.
    conditioning: ["running"],

    // Flexibilidad posterior a la carrera.
    cooldown: ["stretchCalves", "stretchHamstrings"],

    // Priorizamos el tiempo dedicado a correr.
    minutes60: [8, 0, 0, 12, 35, 5],
    minutes90: [10, 0, 0, 17, 55, 8],
  },

  // --------------------------------------------------
  // SESIÓN 5: FULL BODY Y AGILIDAD
  // --------------------------------------------------

  fullBodyAgility: {
    name: "Full Body + agilidad",

    // Preparación general del cuerpo.
    mobility: ["hipMobility", "shoulderMobility"],

    // Potencia y desplazamientos laterales.
    power: ["swing", "lateralShuffle"],

    // Trabajo de fuerza global.
    main: ["squat", "horizontalPush", "horizontalPull"],

    // Core y cadena posterior.
    accessory: ["plank", "gluteHinge"],

    // Tracción vertical adicional en sesiones largas.
    extraAccessory: ["verticalPull"],

    // Acondicionamiento cardiovascular final.
    conditioning: ["running"],

    // Estiramientos del tren superior e inferior.
    cooldown: ["stretchQuadriceps", "stretchChest"],

    // Distribución de minutos por bloque.
    minutes60: [8, 10, 22, 10, 5, 5],
    minutes90: [10, 15, 32, 15, 10, 8],
  },
};
// ======================================================
// BLOQUE 4: FUNCIONES REUTILIZABLES DE CONSTRUCCIÓN
// ======================================================

// Construimos los slots aplicando las reglas deportivas.
const createSlots = (slotNames, rules) => {
  // Recorremos los nombres de los slots recibidos.
  return slotNames.map((slotName) => {
    // Creamos un nuevo objeto con los requisitos y las reglas.
    return {
      // Recuperamos los filtros del ejercicio.
      ...exerciseSlots[slotName],

      // Incorporamos series, repeticiones, descansos y RPE.
      ...rules,
    };
  });
};
// Construimos los ejercicios de potencia y agilidad.
const createPowerSlots = (slotNames, isLongSession) => {
  // Recorremos todos los slots del bloque.
  return slotNames.map((slotName) => {
    // Recuperamos los requisitos del ejercicio.
    const slot = exerciseSlots[slotName];

    // Comprobamos si el ejercicio se registra mediante tiempo.
    if (slot.tracking_type === "time") {
      return {
        ...slot,

        // Aplicamos las reglas de agilidad por tiempo.
        sets: 2,
        duration_seconds: 20,
        rest_seconds: 60,
        target_rpe: 6,
      };
    }

    // Comprobamos si es un ejercicio de agilidad por repeticiones.
    if (slot.category === "agility") {
      return {
        ...slot,
        ...hybridRules.agility,
      };
    }

    // Si no cumple las condiciones anteriores,
    // aplicamos las reglas de potencia y pliometría.
    return {
      ...slot,
      ...hybridRules.power,

      // Aumentamos las series en sesiones de 90 minutos.
      sets: isLongSession ? 3 : 2,
    };
  });
};
// Construimos los ejercicios complementarios y de core.
const createAccessorySlots = (slotNames) => {
  // Recorremos los slots complementarios.
  return slotNames.map((slotName) => {

    // La plancha requiere duración en lugar de repeticiones.
    if (slotName === "plank") {
      return {
        ...exerciseSlots[slotName],

        // Aplicamos las reglas específicas de la plancha.
        sets: 2,
        duration_seconds: 30,
        rest_seconds: 45,
        target_rpe: 7,
      };
    }

    // Para el resto aplicamos las reglas complementarias.
    return {
      ...exerciseSlots[slotName],
      ...hybridRules.accessory,
    };
  });
};
// Construimos una sesión de entrenamiento híbrido.
const createWorkout = (workout, dayNumber, minutes) => {
  // Comprobamos si la sesión es de 90 minutos.
  const isLongSession = minutes === 90;

  // Desestructuramos el array de tiempos para obtener
  // los minutos correspondientes a cada bloque.
  const [
    warmupMinutes,
    powerMinutes,
    mainMinutes,
    accessoryMinutes,
    conditioningMinutes,
    cooldownMinutes,
  ] = isLongSession
    ? workout.minutes90
    : workout.minutes60;

  // Si la sesión es larga, añadimos los ejercicios extra.
  // Si es corta, mantenemos únicamente los complementarios.
  const accessorySlots = isLongSession
    ? [...workout.accessory, ...workout.extraAccessory]
    : [...workout.accessory];

  // Construimos los seis posibles bloques deportivos.
  const blocks = [

    // ------------------------------------------------
    // BLOQUE DE ENTRENAMIENTO 1: CALENTAMIENTO
    // ------------------------------------------------
    {
      block_type: "warmup",
      estimated_minutes: warmupMinutes,

      slots: [
        {
          // Incorporamos los requisitos del cardio suave.
          ...exerciseSlots.warmupCardio,

          // Adaptamos la duración a la sesión.
          sets: 1,
          duration_seconds: isLongSession ? 360 : 300,
          target_rpe: 3,
        },

        // Añadimos los ejercicios de movilidad articular.
        ...createSlots(
          workout.mobility,
          hybridRules.mobility
        ),
      ],
    },

    // ------------------------------------------------
    // BLOQUE DE ENTRENAMIENTO 2: POTENCIA Y AGILIDAD
    // ------------------------------------------------
    {
      block_type: "power",
      estimated_minutes: powerMinutes,

      // Construimos los ejercicios de potencia y agilidad.
      slots: createPowerSlots(
        workout.power,
        isLongSession
      ),
    },

    // ------------------------------------------------
    // BLOQUE DE ENTRENAMIENTO 3: FUERZA PRINCIPAL
    // ------------------------------------------------
    {
      block_type: "main",
      estimated_minutes: mainMinutes,

      // Aplicamos las reglas de fuerza principal.
      slots: createSlots(workout.main, {
        ...hybridRules.main,

        // Adaptamos el número de series a la duración.
        sets: isLongSession ? 4 : 3,
      }),
    },

    // ------------------------------------------------
    // BLOQUE DE ENTRENAMIENTO 4: COMPLEMENTARIOS Y CORE
    // ------------------------------------------------
    {
      block_type: "accessory",
      estimated_minutes: accessoryMinutes,

      // Construimos los ejercicios complementarios.
      slots: createAccessorySlots(accessorySlots),
    },

    // ------------------------------------------------
    // BLOQUE DE ENTRENAMIENTO 5: CARDIOVASCULAR
    // ------------------------------------------------
    {
      block_type: "conditioning",
      estimated_minutes: conditioningMinutes,

      // Construimos los ejercicios de carrera.
      slots: createSlots(workout.conditioning, {
        sets: 1,

        // Convertimos los minutos de carrera a segundos.
        duration_seconds: conditioningMinutes * 60,

        // Establecemos una intensidad moderada.
        target_rpe: 4,
      }),
    },

    // ------------------------------------------------
    // BLOQUE DE ENTRENAMIENTO 6: VUELTA A LA CALMA
    // ------------------------------------------------
    {
      block_type: "cooldown",
      estimated_minutes: cooldownMinutes,

      // Aplicamos las reglas de flexibilidad.
      slots: createSlots(
        workout.cooldown,
        hybridRules.flexibility
      ),
    },
  ];

  // Si no existe fuerza principal, estamos ante una
  // de nuestras sesiones específicas de carrera.
  if (workout.main.length === 0) {

    // Localizamos las posiciones de los bloques.
    const accessoryIndex = 3;
    const conditioningIndex = 4;

    // Intercambiamos las posiciones mediante desestructuración.
    // Así realizamos la carrera antes del trabajo de core.
    [blocks[accessoryIndex], blocks[conditioningIndex]] = [
      blocks[conditioningIndex],
      blocks[accessoryIndex],
    ];
  }

  // Devolvemos la sesión completamente estructurada.
  return {
    name: workout.name,

    // Indicamos la posición de la sesión dentro del ciclo.
    day_number: dayNumber,

    // Guardamos la duración total prevista.
    estimated_minutes: minutes,

    // Eliminamos los bloques con cero minutos,
    // porque no forman parte de esta sesión.
    blocks: blocks.filter((block) => {
      return block.estimated_minutes > 0;
    }),
  };
};
// ======================================================
// BLOQUE 5: GENERACIÓN DE LAS PLANTILLAS HÍBRIDAS
// ======================================================

// Construimos una plantilla completa de entrenamiento.
const createTemplate = (workoutNames, minutes) => {
  return {
    // Identificamos la modalidad deportiva.
    goal: "hybrid",

    // Obtenemos el número de sesiones del ciclo.
    days_per_cycle: workoutNames.length,

    // Establecemos la duración de cada sesión.
    session_minutes: minutes,

    // Recorremos las sesiones seleccionadas.
    workouts: workoutNames.map((workoutName, index) => {
      // Construimos cada sesión según su configuración.
      return createWorkout(
        hybridWorkouts[workoutName],
        index + 1,
        minutes
      );
    }),
  };
};

// Distribución del entrenamiento híbrido de tres días.
const hybrid3Days = [
  "upperBody",
  "lowerBody",
  "runningAgilityCore",
];

// Distribución del entrenamiento híbrido de cuatro días.
const hybrid4Days = [
  "upperBody",
  "runningCore",
  "lowerBody",
  "fullBodyAgility",
];

// Generamos las cuatro plantillas híbridas.
const hybridTemplates = [
  // Tres días y 60 minutos.
  createTemplate(hybrid3Days, 60),

  // Tres días y 90 minutos.
  createTemplate(hybrid3Days, 90),

  // Cuatro días y 60 minutos.
  createTemplate(hybrid4Days, 60),

  // Cuatro días y 90 minutos.
  createTemplate(hybrid4Days, 90),
];

// Exportamos las plantillas para el futuro generador.
export default hybridTemplates;