import { ExerciseSessionNote } from "./exercise-session-note.model.ts";
import { WorkoutSession } from "./workout-session.model.ts";
// Importamos todos los modelos.
import TrainingPlan from "./trainingPlan.model.js";
import Exercise from "./exercise.model.js";
import Workout from "./workout.model.js";
import WorkoutExercise from "./workoutExercise.model.js";
import ExerciseHistory from "./exercise-history.model.js";
import User from "./user.model.js";
import UserSession from "./user-session.model.js";
import { SessionFamily } from "./session-family.model.ts";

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

// RELACIÓN 4: WorkoutExercise - ExerciseHistory.

// Un ejercicio programado tiene muchos registros de series.
WorkoutExercise.hasMany(ExerciseHistory, {
  foreignKey: "workout_exercise_id",
  as: "exerciseHistory",
  onUpdate: "CASCADE",
  onDelete: "RESTRICT",
});

// Cada registro de serie pertenece a un ejercicio programado.
ExerciseHistory.belongsTo(WorkoutExercise, {
  foreignKey: "workout_exercise_id",
  as: "workoutExercise",
  onUpdate: "CASCADE",
  onDelete: "RESTRICT",
});

User.hasMany(SessionFamily, {
  foreignKey: "user_id", as: "sessionFamilies", onDelete: "CASCADE", onUpdate: "CASCADE",
});
SessionFamily.belongsTo(User, {
  foreignKey: "user_id", as: "user", onDelete: "CASCADE", onUpdate: "CASCADE",
});

// PostgreSQL impone la FK compuesta (familia, propietario), no una segunda FK simple.
SessionFamily.hasMany(UserSession, { foreignKey: "family_id", as: "generations", constraints: false });
UserSession.belongsTo(SessionFamily, { foreignKey: "family_id", as: "family", constraints: false });

User.hasMany(UserSession, {
  foreignKey: "user_id",
  as: "sessions",
  onUpdate: "CASCADE",
  onDelete: "CASCADE",
});

UserSession.belongsTo(User, {
  foreignKey: "user_id",
  as: "user",
  onUpdate: "CASCADE",
  onDelete: "CASCADE",
});
// RELACIÓN 6: User - TrainingPlan.

// Un usuario puede tener muchos planes de entrenamiento.
User.hasMany(TrainingPlan, {
  foreignKey: {
    name: "user_id",
    allowNull: false,
  },
  as: "trainingPlans",
  onUpdate: "CASCADE",
  onDelete: "RESTRICT",
});

// Cada plan pertenece a un único usuario.
TrainingPlan.belongsTo(User, {
  foreignKey: {
    name: "user_id",
    allowNull: false,
  },
  as: "user",
  onUpdate: "CASCADE",
  onDelete: "RESTRICT",
});
for (const [parent, key, alias] of [
  [User, "user_id", "owner"],
  [TrainingPlan, "plan_id", "plan"],
  [Workout, "workout_id", "workout"],
]) {
  parent.hasMany(WorkoutSession, { as: "workoutSessions", foreignKey: key });
  WorkoutSession.belongsTo(parent, { as: alias, foreignKey: key });
}
WorkoutSession.hasMany(ExerciseHistory, { as: "records", foreignKey: "workout_session_id" });
ExerciseHistory.belongsTo(WorkoutSession, { as: "execution", foreignKey: "workout_session_id" });

for (const [parent, alias, key] of [
  [WorkoutSession, "execution", "workout_session_id"],
  [WorkoutExercise, "workoutExercise", "workout_exercise_id"],
]) {
  parent.hasMany(ExerciseSessionNote, { as: parent === WorkoutSession ? "notes" : "sessionNotes", foreignKey: key });
  ExerciseSessionNote.belongsTo(parent, { as: alias, foreignKey: key });
}

export {
  ExerciseSessionNote,
  WorkoutSession,
  TrainingPlan,
  Exercise,
  Workout,
  WorkoutExercise,
  ExerciseHistory,
  User,
  UserSession,
  SessionFamily,
};
