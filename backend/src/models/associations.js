// Importamos todos los modelos.
import TrainingPlan from "./trainingPlan.model.js";
import Exercise from "./exercise.model.js";
import Workout from "./workout.model.js";
import WorkoutExercise from "./workoutExercise.model.js";

// RELACIÓN 1: TrainingPlan - Workout.

// Un plan tiene muchos entrenamientos.
TrainingPlan.hasMany(Workout, {
  foreignKey: "plan_id",
  as: "workouts",
  onUpdate: "CASCADE",
  onDelete: "RESTRICT",
});

// Un entrenamiento pertenece a un plan.
Workout.belongsTo(TrainingPlan, {
  foreignKey: "plan_id",
  as: "plan",
  onUpdate: "CASCADE",
  onDelete: "RESTRICT",
});

// RELACIÓN 2: Workout - WorkoutExercise.

// Un entrenamiento tiene muchos ejercicios programados.
Workout.hasMany(WorkoutExercise, {
  foreignKey: "workout_id",
  as: "workoutExercises",
  onUpdate: "CASCADE",
  onDelete: "RESTRICT",
});

// Un ejercicio programado pertenece a un entrenamiento.
WorkoutExercise.belongsTo(Workout, {
  foreignKey: "workout_id",
  as: "workout",
  onUpdate: "CASCADE",
  onDelete: "RESTRICT",
});

// RELACIÓN 3: Exercise - WorkoutExercise.

// Un ejercicio puede aparecer en muchos entrenamientos.
Exercise.hasMany(WorkoutExercise, {
  foreignKey: "exercise_id",
  as: "workoutExercises",
  onUpdate: "CASCADE",
  onDelete: "RESTRICT",
});

// Un ejercicio programado referencia un ejercicio del catálogo.
WorkoutExercise.belongsTo(Exercise, {
  foreignKey: "exercise_id",
  as: "exercise",
  onUpdate: "CASCADE",
  onDelete: "RESTRICT",
});

// Exportamos todos los modelos.
export {
  TrainingPlan,
  Exercise,
  Workout,
  WorkoutExercise,
};