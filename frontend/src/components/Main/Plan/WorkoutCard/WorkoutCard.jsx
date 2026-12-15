// ======================================================
// BLOQUE 1: IMPORTACIONES
// ======================================================

import { Link } from "react-router-dom";
import {
  Dumbbell,
  Clock,
  ArrowRight,
  CheckCircle,
  PlayCircle,
  Lock,
} from "lucide-react";

import "./WorkoutCard.css";

// Componente encargado de representar un entrenamiento.
const WorkoutCard = ({ workout, planProgress }) => {
  // ========================================
  // 2. ESTADO DEL ENTRENAMIENTO EN EL CICLO
  // ========================================

  // Recuperamos el día que corresponde entrenar.
  const nextDay = planProgress?.nextDay;

  // Avanzar de día y cumplir la prescripción son decisiones independientes.
  const day = planProgress?.days?.find(item => item.id === workout.id);
  const advanced = day?.advanced === true;
  const isCompleted = advanced && day.isCompleted;

  // Comprobamos si es el siguiente entrenamiento.
  const isAvailable =
    nextDay != null && workout.day_number === nextDay;

  // Comprobamos si tiene una sesión pendiente.
  const isInProgress =
    isAvailable && planProgress?.activeSession?.workoutId === workout.id;

  // Identificamos los entrenamientos pendientes y bloqueados.
  const isLocked = !isAvailable && !advanced;

  // ========================================
  // 3. RENDERIZADO DEL ENTRENAMIENTO
  // ========================================

  return (
    <article
      className={`workout-card ${
        isAvailable ? "workout-card--available" : ""
      } ${isCompleted ? "workout-card--completed" : ""} ${
        isLocked ? "workout-card--locked" : ""
      }`}
    >
      {/* Cabecera del entrenamiento. */}
      <div className="workout-card__header">
        <span className="workout-card__day">
          Día {workout.day_number}
        </span>

        <Dumbbell
          className="workout-card__icon"
          aria-hidden="true"
        />
      </div>

      {/* Nombre del entrenamiento. */}
      <h4 className="workout-card__title">
        {workout.name}
      </h4>

      {/* Información del entrenamiento. */}
      <div className="workout-card__details">
        <div className="workout-card__detail">
          <Clock
            className="workout-card__detail-icon"
            aria-hidden="true"
          />

          <span>{workout.estimated_minutes} minutos</span>
        </div>

        <div className="workout-card__detail">
          <Dumbbell
            className="workout-card__detail-icon"
            aria-hidden="true"
          />

          <span>
            {workout.workoutExercises.length} ejercicios
          </span>
        </div>
      </div>

      {advanced && !isCompleted && (
        <div className="workout-card__status">
          <span>Finalizado parcialmente · {day.progress} %</span>
        </div>
      )}
      {/* Entrenamiento completado. */}
      {isCompleted && (
        <div className="workout-card__status workout-card__status--completed">
          <CheckCircle aria-hidden="true" />
          <span>Entrenamiento completado · 100 %</span>
        </div>
      )}

      {/* Siguiente entrenamiento disponible. */}
      {isAvailable && (
        <>
          <div className="workout-card__status workout-card__status--available">
            <PlayCircle aria-hidden="true" />

            <span>
              {isInProgress
                ? (planProgress.activeSession.isCompleted ? "Pendiente de finalizar" : "Entrenamiento en curso")
                : "Siguiente entrenamiento"}
            </span>
          </div>

          {/* Progreso de la sesión pendiente. */}
          {isInProgress && (
            <div className="workout-card__progress">
              <progress
                className="workout-card__progress-bar"
                value={planProgress.activeSession.progress}
                max={100}
                aria-label="Progreso del entrenamiento"
              />

              <span className="workout-card__progress-percentage">
                {planProgress.activeSession.progress}% completado
              </span>
            </div>
          )}

          {/* Acceso al entrenamiento disponible. */}
          <Link
            to={`/workouts/${workout.id}`}
            className="workout-card__link"
          >
            <span>
              {isInProgress
                ? "Continuar entrenamiento"
                : "Ver entrenamiento"}
            </span>

            <ArrowRight
              className="workout-card__link-icon"
              aria-hidden="true"
            />
          </Link>
        </>
      )}

      {/* Entrenamiento pendiente y bloqueado. */}
      {isLocked && (
        <div className="workout-card__status workout-card__status--locked">
          <Lock aria-hidden="true" />
          <span>
            {nextDay == null
              ? "Progreso no disponible"
              : "Pendiente de los días anteriores"}
          </span>
        </div>
      )}
    </article>
  );
};

export default WorkoutCard;