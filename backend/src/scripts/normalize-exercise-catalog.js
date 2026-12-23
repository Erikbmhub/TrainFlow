import { compatible, selection } from "../training-engine/selection.ts";
// Importamos los módulos nativos de Node.js.
// Necesario para leer el JSON de kinetic-es.json
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Obtenemos la ruta absoluta del archivo actual.
const __filename = fileURLToPath(import.meta.url);

// Obtenemos el directorio del script.
const __dirname = path.dirname(__filename);

// Definimos las rutas de los archivos de entrada.
const rawCatalogPath = path.resolve(__dirname, "../data/raw/kinetic-es.json");

const selectedExercisesPath = path.resolve(
  __dirname,
  "../data/catalog/selected-exercises.json",
);

const exerciseOverridesPath = path.resolve(
  __dirname,
  "../data/catalog/exercise-overrides.json",
);
// Definimos la ruta del diccionario de imágenes.
const exerciseImagesPath = path.resolve(
  __dirname,
  "../data/catalog/exercise-images.json",
);

// Definimos el directorio de las imágenes del frontend.
const imagesDirectory = path.resolve(
  __dirname,
  "../../../frontend/public/images/exercises",
);
// Definimos la ruta del catálogo normalizado.
const outputCatalogPath = path.resolve(
  __dirname,
  "../data/catalog/exercises.json",
);
// FUNCIONES REUTILIZABLES
// Función reutilizable para leer archivos JSON.
const readJsonFile = (filePath) => {
  // Leemos el contenido del archivo como texto.
  const content = fs.readFileSync(filePath, "utf8");

  // Convertimos el texto JSON en datos de JavaScript.
  return JSON.parse(content);
};

// Función reutilizable para validar textos no vacíos.
const isValidString = (value) => {
  return typeof value === "string" && value.trim().length > 0;
};
// Función reutilizable para validar arrays de strings.
const isValidStringArray = (value) => {
  // Comprobamos que el valor sea un array.
  return (
    Array.isArray(value) &&
    value.every((item) => {
      // Comprobamos que cada elemento sea un texto válido.
      return isValidString(item);
    })
  );
};
// Función para validar textos opcionales.
const isValidOptionalString = (value) => {
  return value === null || isValidString(value);
};
// Leemos el catálogo original de Kinetic.
const rawCatalog = readJsonFile(rawCatalogPath);

// Leemos los ejercicios seleccionados.
const selectedExercises = readJsonFile(selectedExercisesPath);

// Leemos las adaptaciones de TrainFlow.
const exerciseOverrides = readJsonFile(exerciseOverridesPath);
// Leemos las asociaciones de imágenes.
const exerciseImages = readJsonFile(exerciseImagesPath);

// Validamos los archivos de imágenes.
for (const [externalId, imageName] of Object.entries(exerciseImages)) {
  if (!isValidString(imageName) || !/^[a-z0-9-]+\.webp$/.test(imageName)) {
    throw new Error(`Nombre de imagen no válido: ${externalId}`);
  }

  const imagePath = path.join(imagesDirectory, imageName);

  if (!fs.existsSync(imagePath)) {
    throw new Error(`Imagen no encontrada: ${imageName}`);
  }
}

console.log("Validación correcta: archivos de imágenes.");

// Obtenemos los arrays de ejercicios de cada grupo.
const exerciseGroups = Object.values(selectedExercises);

// Unificamos los grupos en un único array de slugs.
const selectedSlugs = exerciseGroups.flat();

// Creamos una colección de slugs únicos.
const uniqueSelectedSlugs = new Set(selectedSlugs);

// Validamos que no existan slugs duplicados.
if (selectedSlugs.length !== uniqueSelectedSlugs.size) {
  throw new Error("Existen slugs duplicados en la selección.");
}

// Confirmamos que la validación se ha superado.
console.log("Validación correcta: slugs únicos.");

// Filtramos el catálogo original utilizando el Set de slugs únicos.
const filteredExercises = rawCatalog.filter((exercise) => {
  return uniqueSelectedSlugs.has(exercise.slug);
});
// Creamos un Set con los slugs de los ejercicios recuperados.
const recoveredSlugs = new Set(
  filteredExercises.map((exercise) => {
    return exercise.slug;
  }),
);

// Buscamos los slugs seleccionados que no hemos recuperado.
const missingSlugs = selectedSlugs.filter((slug) => {
  return !recoveredSlugs.has(slug);
});

// Comprobamos si falta algún ejercicio.
if (missingSlugs.length > 0) {
  // Mostramos los identificadores de los ejercicios que faltan.
  console.log("Ejercicios no encontrados:", missingSlugs);

  // Detenemos el programa.
  throw new Error("Faltan ejercicios seleccionados.");
}

// Confirmamos que la validación se ha superado.
console.log("Validación correcta: integridad de la selección.");

// Buscamos los ejercicios que no tienen una adaptación.
const missingOverrides = selectedSlugs.filter((slug) => {
  return !Object.hasOwn(exerciseOverrides, slug);
});

// Comprobamos si falta alguna adaptación.
if (missingOverrides.length > 0) {
  // Mostramos los slugs que no tienen adaptación.
  console.log("Adaptaciones no encontradas:", missingOverrides);

  // Detenemos el proceso de normalización.
  throw new Error("Faltan adaptaciones de ejercicios.");
}

// Confirmamos que la validación se ha superado.
console.log("Validación correcta: adaptaciones existentes.");

// Normalizamos todos los ejercicios seleccionados.
const originalSelection = filteredExercises.map((originalExercise) => {
  // Obtenemos el slug del ejercicio original.
  const slug = originalExercise.slug;

  // Recuperamos su adaptación mediante el slug.
  const adaptedExercise = exerciseOverrides[slug];

  // Recuperamos la imagen mediante el identificador externo.
  const imageName = exerciseImages[originalExercise.id] ?? null;

  // Devolvemos el ejercicio con la estructura de TrainFlow.
  return {
    name: adaptedExercise.name,
    description: adaptedExercise.description,
    instructions: adaptedExercise.instructions,
    category: adaptedExercise.category,
    primary_muscle: adaptedExercise.primary_muscle,
    secondary_muscles: adaptedExercise.secondary_muscles,
    equipment: adaptedExercise.equipment,
    movement_type: adaptedExercise.movement_type,
    tracking_type: adaptedExercise.tracking_type,
    difficulty: null,
    image_url: imageName ? `/images/exercises/${imageName}` : null,
    video_url: originalExercise.youtube?.url ?? null,
    source: "kinetic",
    external_id: originalExercise.id,
  };
});

// Validamos que todos los ejercicios seleccionados se han normalizado.
if (originalSelection.length !== selectedSlugs.length) {
  // Detenemos el programa si las cantidades no coinciden.
  throw new Error("El número de ejercicios normalizados no coincide.");
}

// Confirmamos que la validación se ha superado.
console.log("Validación correcta: número de ejercicios.");

// La ampliación adapta registros de la misma descarga. La selección histórica prevalece.
const expansion = readJsonFile(path.join(path.dirname(outputCatalogPath), "exercises-expansion.json"));
const originals = new Map(rawCatalog.map(row => [row.id, row]));
const unique = new Map();
let duplicates = 0;
for (const row of [...expansion, ...originalSelection]) {
  const raw = originals.get(row.external_id);
  if (!raw || row.source !== "kinetic" || !isValidString(raw.id))
    throw new Error("Origen desconocido en la adaptación.");
  const key = row.source + ":" + row.external_id;
  if (unique.has(key)) duplicates++;
  const image = exerciseImages[raw.id];
  const image_url = image ? "/images/exercises/" + image : row.image_url;
  if (image_url && (!/^\/images\/exercises\/[a-z0-9-]+\.webp$/.test(image_url)
      || !fs.existsSync(path.join(imagesDirectory, path.basename(image_url)))))
    throw new Error("Recurso local incorrecto: " + key);
  const video_url = row.video_url ?? raw.youtube?.url ?? null;
  if (video_url && !/^https:\/\/(www\.)?youtube\.com\//.test(video_url))
    throw new Error("Vídeo no reconocido: " + key);
  unique.set(key, { ...row, image_url, video_url });
}
if (originals.size !== rawCatalog.length || unique.size !== originals.size)
  throw new Error("Hay identificadores duplicados o registros sin adaptación. Revisar antes de publicar.");
const normalizedExercises = [...unique.values()].sort((a,b) => a.external_id.localeCompare(b.external_id));
console.log("Adaptaciones duplicadas:", duplicates);

// Validamos los campos de texto obligatorios.
const validRequiredFields = normalizedExercises.every((exercise) => {
  return (
    isValidString(exercise.name) &&
    isValidString(exercise.instructions) &&
    isValidString(exercise.category) &&
    isValidString(exercise.tracking_type) &&
    isValidString(exercise.source) &&
    isValidString(exercise.external_id)
  );
});

// Detenemos el programa si algún campo obligatorio no es válido.
if (!validRequiredFields) {
  throw new Error("Existen campos obligatorios no válidos.");
}

// Confirmamos que la validación se ha superado.
console.log("Validación correcta: campos obligatorios.");

// Definimos las categorías permitidas en TrainFlow.
const validCategories = [
  "strength",
  "cardio",
  "power",
  "agility",
  "mobility",
  "flexibility",
];

// Recuperamos los ejercicios con categorías incorrectas.
const invalidCategoryExercises = normalizedExercises.filter((exercise) => {
  return !validCategories.includes(exercise.category);
});

// Comprobamos si existen ejercicios con categorías incorrectas.
if (invalidCategoryExercises.length > 0) {
  // Mostramos los ejercicios que contienen errores.
  console.table(invalidCategoryExercises, ["name", "category"]);

  // Detenemos el proceso de normalización.
  throw new Error("Existen categorías no válidas.");
}

// Confirmamos que la validación se ha superado.
console.log("Validación correcta: categorías.");

// Definimos los tipos de registro permitidos.
const validTrackingTypes = [
  "weight_reps",
  "reps",
  "time",
  "distance",
  "distance_time",
  "weight_distance",
  "weight_time",
  "weight_distance_time",
];

// Recuperamos los ejercicios con tipos de registro incorrectos.
const invalidTrackingExercises = normalizedExercises.filter((exercise) => {
  return !validTrackingTypes.includes(exercise.tracking_type);
});

// Comprobamos si existen tipos de registro incorrectos.
if (invalidTrackingExercises.length > 0) {
  // Mostramos los ejercicios que contienen errores.
  console.table(invalidTrackingExercises, ["name", "tracking_type"]);

  // Detenemos el proceso de normalización.
  throw new Error("Existen tipos de registro no válidos.");
}

// Confirmamos que la validación se ha superado.
console.log("Validación correcta: tipos de registro.");

// Recuperamos los ejercicios con músculos o equipamiento no válidos.
const invalidMuscleEquipmentExercises = normalizedExercises.filter(
  (exercise) => {
    // Validamos el músculo principal.
    const validPrimaryMuscle =
      exercise.primary_muscle === null ||
      isValidString(exercise.primary_muscle);

    // Validamos los músculos secundarios.
    const validSecondaryMuscles = isValidStringArray(
      exercise.secondary_muscles,
    );

    // Validamos el equipamiento.
    const validEquipment = isValidStringArray(exercise.equipment);

    // Recuperamos el ejercicio si alguno de sus campos no es válido.
    return !validPrimaryMuscle || !validSecondaryMuscles || !validEquipment;
  },
);

// Comprobamos si existen ejercicios incorrectos.
if (invalidMuscleEquipmentExercises.length > 0) {
  // Mostramos los ejercicios que contienen errores.
  console.table(invalidMuscleEquipmentExercises, [
    "name",
    "primary_muscle",
    "secondary_muscles",
    "equipment",
  ]);

  // Detenemos el proceso de normalización.
  throw new Error("Existen músculos o equipamientos no válidos.");
}

// Confirmamos que la validación se ha superado.
console.log("Validación correcta: músculos y equipamiento.");

// Definimos los campos esperados del catálogo normalizado.
const expectedFields = [
  "name",
  "description",
  "instructions",
  "category",
  "primary_muscle",
  "secondary_muscles",
  "equipment",
  "movement_type",
  "tracking_type",
  "difficulty",
  "image_url",
  "video_url",
  "source",
  "external_id",
];
// Recuperamos los ejercicios con una estructura incorrecta.
const invalidStructureExercises = normalizedExercises.filter((exercise) => {
  // Obtenemos las propiedades del ejercicio.
  const exerciseFields = Object.keys(exercise);

  // Comprobamos que el número de campos sea correcto.
  const validFieldCount = exerciseFields.length === expectedFields.length;

  // Comprobamos que existan todos los campos esperados.
  const validFieldNames = expectedFields.every((field) => {
    return exerciseFields.includes(field);
  });

  // Recuperamos el ejercicio si alguna comprobación falla.
  return !validFieldCount || !validFieldNames;
});

// Comprobamos si existen ejercicios con una estructura incorrecta.
if (invalidStructureExercises.length > 0) {
  // Mostramos los ejercicios incorrectos.
  console.table(invalidStructureExercises, ["name", "external_id"]);

  // Detenemos el programa.
  throw new Error("Existen ejercicios con una estructura incorrecta.");
}

// Confirmamos que la validación se ha superado.
console.log("Validación correcta: estructura de los ejercicios.");

// Definimos los niveles de dificultad permitidos.
const validDifficulties = ["beginner", "intermediate", "advanced"];

// Recuperamos los ejercicios con campos opcionales incorrectos.
const invalidOptionalFields = normalizedExercises.filter((exercise) => {
  // Validamos los campos opcionales.
  const validDescription = isValidOptionalString(exercise.description);
  const validMovementType = isValidOptionalString(exercise.movement_type);
  const validImageUrl = isValidOptionalString(exercise.image_url);
  const validVideoUrl = isValidOptionalString(exercise.video_url);

  // Validamos el nivel de dificultad.
  const validDifficulty =
    exercise.difficulty === null ||
    validDifficulties.includes(exercise.difficulty);

  // Recuperamos el ejercicio si algún campo no es válido.
  return (
    !validDescription ||
    !validMovementType ||
    !validImageUrl ||
    !validVideoUrl ||
    !validDifficulty
  );
});

// Comprobamos si existen ejercicios incorrectos.
if (invalidOptionalFields.length > 0) {
  // Mostramos los ejercicios que contienen errores.
  console.table(invalidOptionalFields, [
    "name",
    "description",
    "movement_type",
    "image_url",
    "video_url",
    "difficulty",
  ]);

  // Detenemos el programa.
  throw new Error("Existen campos opcionales no válidos.");
}

// Confirmamos que la validación se ha superado.
console.log("Validación correcta: campos opcionales.");

// Convertimos los ejercicios normalizados en texto JSON.
const master = normalizedExercises.map(row => {
  const automatic = Object.keys(selection).some(key => compatible(row, key));
  const legacy = uniqueSelectedSlugs.has(originals.get(row.external_id).slug);
  const review = [];
  if (!automatic) {
    if (row.movement_type && !row.equipment.includes("other"))
      review.push("Sin variante V1 verificada para método, material y dosis");
    if (!row.equipment.length || row.equipment.includes("other")) review.push("Material sin concretar");
    if (row.difficulty === "advanced") review.push("Técnica avanzada pendiente de revisión");
    if (originals.get(row.external_id).slug === "side-bridge")
      review.push("Las instrucciones indican sostener por tiempo y el registro pide repeticiones");
    if (!row.movement_type) review.push("Patrón ausente");
    if (!row.description) review.push("Descripción ausente");
    if (!row.difficulty) review.push("Dificultad sin clasificar");
  }
  return { ...row, legacy, automatic, review };
});
console.log("Aptos V1:", master.filter(row => row.automatic).length);
const normalizedCatalogContent = JSON.stringify(master, null, 2);
// Escribimos el catálogo normalizado en el archivo JSON.
fs.writeFileSync(outputCatalogPath, normalizedCatalogContent.replaceAll("\n", process.platform === "win32" ? "\r\n" : "\n"), "utf8");

// Confirmamos la generación del catálogo.
console.log("Catálogo normalizado generado correctamente.");
console.log("Total de ejercicios:", normalizedExercises.length);
console.log("Archivo generado:", outputCatalogPath);
// Contabilizamos los ejercicios con imagen.
const exercisesWithImages = normalizedExercises.filter(
  (exercise) => exercise.image_url !== null,
).length;

console.log("Ejercicios con imagen:", exercisesWithImages);

console.log(
  "Ejercicios sin imagen:",
  normalizedExercises.length - exercisesWithImages,
);
