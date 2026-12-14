import { useState, useEffect } from "react";
import { getGlobalExerciseHistory } from "../../../../services/workout.service";
import {
  Dumbbell,
  Layers,
  Repeat,
  Timer,
  Gauge,
  Clock,
  Route,
} from "lucide-react";
import LoadingIndicator from "../../../LoadingIndicator";
import SetForm from "./SetForm";
import ExerciseDetail from "./ExerciseDetail";
import "./ExerciseCard.css";

// Componente encargado de representar un ejercicio programado.
const ExerciseCard = ({
  workoutExercise,
  sessionUuid,
  onExerciseCompleted,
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
  // ========================================
  // 2. ESTADOS DEL HISTORIAL
  // ========================================

  // Almacenamos el historial del ejercicio.
  const [exerciseHistory, setExerciseHistory] = useState([]);

  // Controlamos la carga del historial.
  const [historyAttempt, setHistoryAttempt] = useState(0);
  const [historyLoading, setHistoryLoading] = useState(true);

  // Almacenamos posibles errores.
  const [historyError, setHistoryError] = useState(null);

  // Controlamos la apertura de la ficha del ejercicio.
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  // ========================================
  // 3. RECUPERAR EL HISTORIAL DEL EJERCICIO
  // ========================================

  useEffect(() => {
    // Evitamos actualizar estados de peticiones antiguas.
    let ignore = false;

    const loadHistory = async () => {
      try {
        // Recuperamos el historial global del ejercicio del catálogo.
        const data = await getGlobalExerciseHistory(exercise.id);

        // Almacenamos los datos recuperados.
        if (!ignore) {
          setExerciseHistory(data);
          setHistoryError(null);
        }
      } catch (error) {
        // Gestionamos los posibles errores.
        if (!ignore) {
          setHistoryError(
            error.response?.data?.message ||
              "No se ha podido recuperar el historial.",
          );
        }
      } finally {
        // Finalizamos el estado de carga.
        if (!ignore) {
          setHistoryLoading(false);
        }
      }
    };

    // Ejecutamos la consulta.
    loadHistory();

    // Limpieza del efecto.
    return () => {
      ignore = true;
    };
  }, [exercise.id, historyAttempt]);

  // ========================================
  // 4. OBTENER LA ÚLTIMA SESIÓN ANTERIOR
  // ========================================

  // Excluimos los registros de la sesión actual.
  const previousHistory = exerciseHistory.filter(
    (item) => item.session_uuid !== sessionUuid,
  );

  // Recuperamos el UUID de la última sesión registrada.
  const lastSessionUuid = previousHistory[0]?.session_uuid;

  // Filtramos y ordenamos las series de esa sesión.
  const lastSessionSets = previousHistory
    .filter((item) => item.session_uuid === lastSessionUuid)
    .sort((a, b) => a.set_number - b.set_number);

  // ========================================
  // 5. RENDERIZADO DEL EJERCICIO
  // ========================================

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

            <span className="exercise-card__metric-label">RPE objetivo</span>
          </div>
        )}
      </div>

      {/* Indicaciones adicionales del entrenamiento. */}
      {workoutExercise.notes && (
        <p className="exercise-card__notes">{workoutExercise.notes}</p>
      )}
      {/* Rendimiento de la última sesión anterior. */}
      <div className="exercise-card__history" aria-busy={historyLoading}>
        <h5 className="exercise-card__history-title">Última sesión</h5>

        {/* Estado de carga del historial. */}
        {historyLoading && (
          <LoadingIndicator size="sm" inline message="Consultando historial..." />
        )}

        {/* Error durante la consulta. */}
        {historyError && (
          <>
            <p className="exercise-card__history-error" role="alert">
              {historyError}
            </p>
            <button
              type="button"
              className="workout__retry"
              onClick={() => {
                setHistoryError(null);
                setHistoryLoading(true);
                setHistoryAttempt((previous) => previous + 1);
              }}
            >
              Reintentar historial
            </button>
          </>
        )}

        {/* No existen registros anteriores. */}
        {!historyLoading && !historyError && lastSessionSets.length === 0 && (
          <p className="exercise-card__history-message">
            Todavía no tienes registros anteriores.
          </p>
        )}

        {/* Series de la última sesión. */}
        {lastSessionSets.map((item) => (
          <div key={item.id} className="exercise-card__history-set">
            <span className="exercise-card__history-number">
              Serie {item.set_number}
            </span>

            {item.weight_kg != null && <span>{Number(item.weight_kg)} kg</span>}

            {item.reps != null && <span>{item.reps} reps.</span>}

            {item.duration_seconds != null && (
              <span>{Number((item.duration_seconds / 60).toFixed(2))} min</span>
            )}

            {item.distance_meters != null && (
              <span>{item.distance_meters} m</span>
            )}

            <span>RPE {Number(item.rpe)}</span>
          </div>
        ))}
      </div>
      {/* Registro de series de la sesión actual. */}
      <div className="exercise-card__session-status">
        {sessionUuid ? (
          <SetForm
            key={sessionUuid}
            workoutExercise={workoutExercise}
            sessionUuid={sessionUuid}
            onExerciseCompleted={onExerciseCompleted}
            recoveredSets={recoveredSets}
          />
        ) : (
          <p>Inicia el entrenamiento para registrar tus series.</p>
        )}
      </div>
    </article>
  );
};

export default ExerciseCard;
