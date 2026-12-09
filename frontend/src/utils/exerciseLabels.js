// Traducciones de los grupos musculares.
const muscleLabels = {
  abdominals: {
    es: "Abdominales",
    en: "Abdominals",
  },
  abductors: {
    es: "Abductores",
    en: "Abductors",
  },
  adductors: {
    es: "Aductores",
    en: "Adductors",
  },
  biceps: {
    es: "Bíceps",
    en: "Biceps",
  },
  brachialis: {
    es: "Braquial",
    en: "Brachialis",
  },
  brachioradialis: {
    es: "Braquiorradial",
    en: "Brachioradialis",
  },
  calves: {
    es: "Gemelos",
    en: "Calves",
  },
  chest: {
    es: "Pectorales",
    en: "Chest",
  },
  forearms: {
    es: "Antebrazos",
    en: "Forearms",
  },
  glutes: {
    es: "Glúteos",
    en: "Glutes",
  },
  hamstrings: {
    es: "Isquiotibiales",
    en: "Hamstrings",
  },
  hip_flexors: {
    es: "Flexores de cadera",
    en: "Hip flexors",
  },
  lats: {
    es: "Dorsales",
    en: "Lats",
  },
  "lower-back": {
    es: "Zona lumbar",
    en: "Lower back",
  },
  "middle-back": {
    es: "Espalda media",
    en: "Middle back",
  },
  quadriceps: {
    es: "Cuádriceps",
    en: "Quadriceps",
  },
  shoulders: {
    es: "Hombros",
    en: "Shoulders",
  },
  traps: {
    es: "Trapecios",
    en: "Trapezius",
  },
  triceps: {
    es: "Tríceps",
    en: "Triceps",
  },
};
// Traducciones del equipamiento deportivo.
const equipmentLabels = {
  adjustable_bench: { es: "Banco ajustable", en: "Adjustable bench" },
  ankle_strap: { es: "Tobillera", en: "Ankle strap" },
  barbell: { es: "Barra", en: "Barbell" },
  bench_press_station: { es: "Banco de press", en: "Bench press station" },
  bodyweight: { es: "Peso corporal", en: "Bodyweight" },
  cables: { es: "Poleas", en: "Cables" },
  cones: { es: "Conos", en: "Cones" },
  doorway: { es: "Marco de puerta", en: "Doorway" },
  dumbbell: { es: "Mancuerna", en: "Dumbbell" },
  elliptical_machine: { es: "Elíptica", en: "Elliptical machine" },
  exercise_mat: { es: "Esterilla", en: "Exercise mat" },
  ez_bar: { es: "Barra Z", en: "EZ bar" },
  flat_bench: { es: "Banco plano", en: "Flat bench" },
  handle_attachment: { es: "Agarre de polea", en: "Handle attachment" },
  hip_abduction_machine: {
    es: "Máquina de abductores",
    en: "Hip abduction machine",
  },
  kettlebell: { es: "Pesa rusa", en: "Kettlebell" },
  leg_extension_machine: {
    es: "Máquina de extensión de piernas",
    en: "Leg extension machine",
  },
  leg_press_machine: { es: "Prensa de piernas", en: "Leg press machine" },
  lying_leg_curl_machine: {
    es: "Máquina de curl femoral tumbado",
    en: "Lying leg curl machine",
  },
  medicine_ball: { es: "Balón medicinal", en: "Medicine ball" },
  plyometric_box: { es: "Cajón pliométrico", en: "Plyometric box" },
  reverse_fly_machine: {
    es: "Máquina de aperturas inversas",
    en: "Reverse fly machine",
  },
  rope_attachment: { es: "Cuerda de polea", en: "Rope attachment" },
  rowing_machine: { es: "Máquina de remo", en: "Rowing machine" },
  seated_calf_raise_machine: {
    es: "Máquina de gemelos sentado",
    en: "Seated calf raise machine",
  },
  seated_leg_curl_machine: {
    es: "Máquina de curl femoral sentado",
    en: "Seated leg curl machine",
  },
  shoulder_press_machine: {
    es: "Máquina de press de hombros",
    en: "Shoulder press machine",
  },
  sled: { es: "Trineo", en: "Sled" },
  standing_calf_raise_machine: {
    es: "Máquina de gemelos de pie",
    en: "Standing calf raise machine",
  },
  stationary_bike: { es: "Bicicleta estática", en: "Stationary bike" },
  straight_bar_attachment: {
    es: "Barra recta de polea",
    en: "Straight bar attachment",
  },
  treadmill: { es: "Cinta de correr", en: "Treadmill" },
  wall: { es: "Pared", en: "Wall" },
  weight_plates: { es: "Discos de peso", en: "Weight plates" },
};
// Traducciones de las categorías deportivas.
const categoryLabels = {
  agility: { es: "Agilidad", en: "Agility" },
  cardio: { es: "Cardio", en: "Cardio" },
  flexibility: { es: "Flexibilidad", en: "Flexibility" },
  mobility: { es: "Movilidad", en: "Mobility" },
  power: { es: "Potencia", en: "Power" },
  strength: { es: "Fuerza", en: "Strength" },
};
// Traducciones de los patrones de movimiento.
const movementLabels = {
  anti_rotation: { es: "Antirrotación", en: "Anti-rotation" },
  hinge: { es: "Bisagra de cadera", en: "Hip hinge" },
  horizontal_pull: { es: "Tracción horizontal", en: "Horizontal pull" },
  horizontal_push: { es: "Empuje horizontal", en: "Horizontal push" },
  isolation: { es: "Aislamiento", en: "Isolation" },
  isometric: { es: "Isométrico", en: "Isometric" },
  jump: { es: "Salto", en: "Jump" },
  locomotion: { es: "Locomoción", en: "Locomotion" },
  lunge: { es: "Zancada", en: "Lunge" },
  mobility: { es: "Movilidad", en: "Mobility" },
  squat: { es: "Sentadilla", en: "Squat" },
  stretch: { es: "Estiramiento", en: "Stretch" },
  throw: { es: "Lanzamiento", en: "Throw" },
  vertical_pull: { es: "Tracción vertical", en: "Vertical pull" },
  vertical_push: { es: "Empuje vertical", en: "Vertical push" },
};

// Función reutilizable para obtener una traducción.
const getLabel = (dictionary, value, language = "es") => {
  return dictionary[value]?.[language] ?? value;
};

// Funciones específicas para cada grupo de datos.
const getMuscleLabel = (value, language) =>
  getLabel(muscleLabels, value, language);

const getEquipmentLabel = (value, language) =>
  getLabel(equipmentLabels, value, language);

const getCategoryLabel = (value, language) =>
  getLabel(categoryLabels, value, language);

const getMovementLabel = (value, language) =>
  getLabel(movementLabels, value, language);

// Exportamos las funciones reutilizables.
export {
  getMuscleLabel,
  getEquipmentLabel,
  getCategoryLabel,
  getMovementLabel,
};
