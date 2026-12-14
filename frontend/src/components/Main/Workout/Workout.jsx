import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  ArrowLeft,
  Dumbbell,
  Clock,
  CalendarDays,
  PlayCircle,
  CheckCircle,
} from "lucide-react";
import {
  getWorkoutById,
  getWorkoutProgress,
} from "../../../services/workout.service";
import LoadingIndicator from "../../LoadingIndicator";
import ExerciseCard from "./ExerciseCard";
import "./Workout.css";

// Página de ejecución del entrenamiento.
const Workout = () => {
  const { id } = useParams();
  // Cada entrenamiento tiene su propio progreso, formularios y consultas.
  return <WorkoutSession key={id} id={id} />;
};

const WorkoutSession = ({ id }) => {
  const [attempt, setAttempt] = useState(0);
  const navigate = useNavigate();

  // ========================================
  // 2. ESTADOS DEL COMPONENTE
  // ========================================

  // Almacenamos el entrenamiento completo.
  const [workout, setWorkout] = useState(null);

  // Controlamos el estado de carga.
  const [loading, setLoading] = useState(true);

  // Almacenamos los posibles errores.
  const [error, setError] = useState(null);

  // Identificador único de la sesión de entrenamiento.
  const [sessionUuid, setSessionUuid] = useState(null);

  // Almacenamos los identificadores de los ejercicios completados.
  const [completedExercises, setCompletedExercises] = useState([]);

  // Almacenamos las series recuperadas de una sesión anterior.
  const [recoveredSets, setRecoveredSets] = useState([]);

  // ========================================
  // 3. RECUPERAR EL ENTRENAMIENTO Y SU PROGRESO
  // ========================================

  useEffect(() => {
    // Evitamos actualizar estados de peticiones antiguas.
    let ignore = false;

    const loadWorkout = async () => {
      try {
        // Recuperamos el entrenamiento y su progreso.
        const [workoutData, progressData] = await Promise.all([
          getWorkoutById(id),
          getWorkoutProgress(id),
        ]);

        // Comprobamos que la consulta sigue siendo válida.
        if (!ignore) {
          // Almacenamos el entrenamiento programado.
          setWorkout(workoutData);

          // Recuperamos la sesión pendiente de continuar.
          const activeSession = progressData.activeSession;

          // Restauramos el identificador de sesión.
          setSessionUuid(activeSession?.sessionUuid ?? null);

          // Restauramos los ejercicios completados.
          setCompletedExercises(activeSession?.completedExercises ?? []);

          // Restauramos las series registradas.
          setRecoveredSets(activeSession?.registeredSets ?? []);

          // Limpiamos los errores anteriores.
          setError(null);
        }
      } catch (error) {
        // Gestionamos los posibles errores.
        if (!ignore) {
          setWorkout(null);

          setError(
            error.response?.data?.message ||
              "No se ha podido recuperar el entrenamiento.",
          );
        }
      } finally {
        // Finalizamos el estado de carga.
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    // Ejecutamos las consultas.
    loadWorkout();

    // Limpieza del efecto.
    return () => {
      ignore = true;
    };
  }, [id, attempt]);

  // ========================================
  // 4. INICIAR LA SESIÓN DE ENTRENAMIENTO
  // ========================================

  const handleStartSession = () => {
    // Evitamos generar otro UUID si ya existe una sesión.
    if (sessionUuid) return;

    // Generamos un identificador único.
    const newSessionUuid = crypto.randomUUID();

    // Guardamos el identificador en el estado.
    setSessionUuid(newSessionUuid);
  };

  // ========================================
  // 5. CONTROLAR LOS EJERCICIOS COMPLETADOS
  // ========================================

  const handleExerciseCompleted = (exerciseId) => {
    // Actualizamos el array de ejercicios completados.
    setCompletedExercises((previousExercises) => {
      // Evitamos registrar dos veces el mismo ejercicio.
      if (previousExercises.includes(exerciseId)) {
        return previousExercises;
      }

      // Añadimos el identificador al array.
      return [...previousExercises, exerciseId];
    });
  };

  // ========================================
  // 6. CALCULAR EL PROGRESO DEL ENTRENAMIENTO
  // ========================================

  // Obtenemos el número total de ejercicios.
  const totalExercises = workout?.workoutExercises.length ?? 0;

  // Calculamos el porcentaje de ejercicios completados.
  const workoutProgress =
    totalExercises > 0
      ? Math.round((completedExercises.length / totalExercises) * 100)
      : 0;

  // Comprobamos si el entrenamiento está completado.
  const isWorkoutCompleted =
    totalExercises > 0 && completedExercises.length === totalExercises;

  // ========================================
  // 7. FINALIZAR EL ENTRENAMIENTO
  // ========================================

  const handleFinishWorkout = () => {
    // Impedimos finalizar un entrenamiento incompleto.
    if (!sessionUuid || !isWorkoutCompleted) return;

    // Regresamos a la pantalla del plan.
    navigate("/plan");
  };

  // ========================================
  // 8. RENDERIZADO DEL COMPONENTE
  // ========================================

  return (
    <section className="workout" aria-busy={loading}>
      {/* Enlace para regresar al plan. */}
      <Link to="/plan" className="workout__back">
        <ArrowLeft className="workout__back-icon" aria-hidden="true" />
        Volver a mi plan
      </Link>

      {/* Cabecera de la página. */}
      <div className="workout__header">
        <h2 className="workout__title">Entrenamiento</h2>

        <p className="workout__description">
          Completa tus ejercicios y registra tus series.
        </p>
      </div>

      {/* Estado de carga. */}
      {loading && (
        <LoadingIndicator message="Consultando entrenamiento y progreso..." />
      )}

      {/* Mensaje de error. */}
      {error && (
        <div className="workout__error" role="alert">
          <p>{error}</p>
          <button
            type="button"
            className="workout__retry"
            onClick={() => {
              setError(null);
              setLoading(true);
              setAttempt((previous) => previous + 1);
            }}
          >
            Reintentar consulta
          </button>
        </div>
      )}

      {/* Información del entrenamiento. */}
      {!loading && !error && workout && (
        <>
          <article className="workout__summary">
            <h3 className="workout__name">{workout.name}</h3>

            <div className="workout__details">
              <div className="workout__detail">
                <CalendarDays
                  className="workout__detail-icon"
                  aria-hidden="true"
                />
                <span>Día {workout.day_number}</span>
              </div>

              <div className="workout__detail">
                <Clock className="workout__detail-icon" aria-hidden="true" />
                <span>{workout.estimated_minutes} minutos</span>
              </div>

              <div className="workout__detail">
                <Dumbbell className="workout__detail-icon" aria-hidden="true" />
                <span>{workout.workoutExercises.length} ejercicios</span>
              </div>
            </div>
          </article>
          {/* Inicio de la sesión de entrenamiento. */}
          <div className="workout__session">
            {/* Progreso global del entrenamiento. */}
            {sessionUuid && (
              <div className="workout__progress">
                {/* Cabecera del progreso. */}
                <div className="workout__progress-header">
                  <h3 className="workout__progress-title">
                    Progreso del entrenamiento
                  </h3>

                  <span className="workout__progress-count">
                    {completedExercises.length}/{totalExercises}
                  </span>
                </div>

                {/* Barra de progreso global. */}
                <progress
                  className="workout__progress-bar"
                  value={workoutProgress}
                  max={100}
                  aria-label="Progreso del entrenamiento"
                />

                {/* Porcentaje completado. */}
                <p className="workout__progress-percentage">
                  {workoutProgress}% completado
                </p>

                {/* Confirmación de todos los ejercicios realizados. */}
                {isWorkoutCompleted && (
                  <>
                    <p className="workout__progress-completed" role="status">
                      <CheckCircle aria-hidden="true" />
                      Todos los ejercicios completados.
                    </p>

                    {/* Botón para finalizar el entrenamiento. */}
                    <button
                      type="button"
                      className="workout__finish-button"
                      onClick={handleFinishWorkout}
                    >
                      <CheckCircle size={20} aria-hidden="true" />
                      <span>Finalizar entrenamiento</span>
                    </button>
                  </>
                )}
              </div>
            )}
            {!sessionUuid ? (
              <button
                type="button"
                className="workout__start-button"
                onClick={handleStartSession}
                disabled={workout.plan?.status !== "active"}
              >
                <PlayCircle
                  className="workout__session-icon"
                  aria-hidden="true"
                />

                <span>Iniciar entrenamiento</span>
              </button>
            ) : (
              <div className="workout__session-active" role="status">
                <CheckCircle
                  className="workout__session-icon"
                  aria-hidden="true"
                />

                <span>Entrenamiento en curso</span>
              </div>
            )}
          </div>
          {/* Listado de ejercicios programados. */}
          <section className="workout__exercises">
            <h3 className="workout__exercises-title">
              Ejercicios del entrenamiento
            </h3>

            <div className="workout__exercises-list">
              {/* Enviamos el ejercicio y el identificador de sesión. */}
              {workout.workoutExercises.map((workoutExercise) => (
                <ExerciseCard
                  key={workoutExercise.id}
                  workoutExercise={workoutExercise}
                  sessionUuid={sessionUuid}
                  onExerciseCompleted={handleExerciseCompleted}
                  recoveredSets={recoveredSets.filter(
                    (record) =>
                      record.workout_exercise_id === workoutExercise.id,
                  )}
                />
              ))}
            </div>
          </section>
        </>
      )}
    </section>
  );
};

export default Workout;
