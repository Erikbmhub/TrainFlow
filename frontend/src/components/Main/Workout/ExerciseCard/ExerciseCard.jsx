import { useState } from "react";
import PreviousWorkout from "./PreviousWorkout";
import {
  Dumbbell,
  Layers,
  Repeat,
  Timer,
  Gauge,
  Clock,
  Route,
} from "lucide-react";
import SetForm from "./SetForm";
import ExerciseDetail from "./ExerciseDetail";
import "./ExerciseCard.css";

// Componente encargado de representar un ejercicio programado.
const ExerciseCard = ({
  children,
  references,
  workoutExercise,
  sessionUuid,
  onSave,
  correction,
  blocked,
  recoveredSets,
}) => {
  // ========================================
  // 1. DATOS DEL EJERCICIO
  // ========================================

  // Recuperamos el ejercicio del catálogo.
  const { exercise } = workoutExercise;

  // Traducción de los bloques del entrenamiento.
  const blockLabels = {
    warmup: "Calentamiento",
    power: "Potencia",
    main: "Bloque principal",
    accessory: "Complementarios",
    conditioning: "Acondicionamiento",
    cooldown: "Vuelta a la calma",
  };
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  return (
    <article className="exercise-card">
      {/* Cabecera del ejercicio. */}
      <div className="exercise-card__header">
        <div className="exercise-card__identification">
          <span className="exercise-card__order">
            Ejercicio {workoutExercise.exercise_order}
          </span>

          <span className="exercise-card__block">
            {blockLabels[workoutExercise.block_type]}
          </span>
        </div>

        <Dumbbell className="exercise-card__icon" aria-hidden="true" />
      </div>

      {/* Nombre del ejercicio y apertura de su ficha. */}
      <h4 className="exercise-card__title">
        <button
          type="button"
          className="exercise-card__detail-button"
          onClick={() => setIsDetailOpen(true)}
        >
          {exercise.name}
        </button>
      </h4>
      {/* Mostramos la ficha cuando está abierta. */}
      {isDetailOpen && (
        <ExerciseDetail
          exercise={exercise}
          onClose={() => setIsDetailOpen(false)}
        />
      )}

      {/* Parámetros programados. */}
      <div className="exercise-card__metrics">
        {/* Número de series. */}
        <div className="exercise-card__metric">
          <Layers className="exercise-card__metric-icon" aria-hidden="true" />

          <span className="exercise-card__metric-value">
            {workoutExercise.sets}
          </span>

          <span className="exercise-card__metric-label">Series</span>
        </div>

        {/* Repeticiones, si corresponde. */}
        {workoutExercise.reps != null && (
          <div className="exercise-card__metric">
            <Repeat className="exercise-card__metric-icon" aria-hidden="true" />

            <span className="exercise-card__metric-value">
              {workoutExercise.reps}
            </span>

            <span className="exercise-card__metric-label">Repeticiones</span>
          </div>
        )}

        {/* Duración, si corresponde. */}
        {workoutExercise.duration_seconds != null && (
          <div className="exercise-card__metric">
            <Clock className="exercise-card__metric-icon" aria-hidden="true" />

            <span className="exercise-card__metric-value">
              {Number((workoutExercise.duration_seconds / 60).toFixed(2))} min
            </span>

            <span className="exercise-card__metric-label">Duración</span>
          </div>
        )}

        {/* Distancia, si corresponde. */}
        {workoutExercise.distance_meters != null && (
          <div className="exercise-card__metric">
            <Route className="exercise-card__metric-icon" aria-hidden="true" />

            <span className="exercise-card__metric-value">
              {workoutExercise.distance_meters} m
            </span>

            <span className="exercise-card__metric-label">Distancia</span>
          </div>
        )}

        {/* Tiempo de descanso. */}
        {workoutExercise.rest_seconds != null && (
          <div className="exercise-card__metric">
            <Timer className="exercise-card__metric-icon" aria-hidden="true" />

            <span className="exercise-card__metric-value">
              {workoutExercise.rest_seconds} s
            </span>

            <span className="exercise-card__metric-label">Descanso</span>
          </div>
        )}

        {/* Intensidad objetivo. */}
        {workoutExercise.target_rpe != null && (
          <div className="exercise-card__metric">
            <Gauge className="exercise-card__metric-icon" aria-hidden="true" />

            <span className="exercise-card__metric-value">
              {workoutExercise.target_rpe}
            </span>

            <span className="exercise-card__metric-label">{["aerobic","hiit","recovery"].includes(workoutExercise.method)
              ? "RPE cardiovascular" : workoutExercise.method ? "RPE de fuerza" : "RPE objetivo"}</span>
          </div>
        )}
      </div>

      {/* Indicaciones adicionales del entrenamiento. */}
      {workoutExercise.notes && (
        <p className="exercise-card__notes">{workoutExercise.notes}</p>
      )}
      {workoutExercise.interval && <p className="exercise-card__notes">
        {workoutExercise.interval.repetitions} × {workoutExercise.interval.workSeconds} s de carrera
        · {workoutExercise.interval.recoverySeconds} s de recuperación entre intervalos.
      </p>}
      {references && <PreviousWorkout reference={references[exercise.id]} />}
      {/* Registro de series de la sesión actual. */}
      <div className="exercise-card__session-status">
        {sessionUuid ? (
          <SetForm
            key={sessionUuid}
            workoutExercise={workoutExercise}
            sessionUuid={sessionUuid}
            onSave={onSave}
            correction={correction}
            blocked={blocked}
            recoveredSets={recoveredSets}
          />
        ) : (
          <p>Inicia el entrenamiento para registrar tus series.</p>
        )}
      </div>
      {children}
    </article>
  );
};

export default ExerciseCard;
