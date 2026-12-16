import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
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
import { getWorkoutReferences } from "../../../services/workout-session.service";
import LoadingIndicator from "../../LoadingIndicator";
import WorkoutProgress from "./WorkoutProgress/WorkoutProgress";
import { useAuth } from "../../../hooks/useAuth";
import { useWorkoutExecution } from "./useWorkoutExecution";
import FinishWorkoutDialog from "./FinishWorkoutDialog";
import Motivation from "./Motivation";
import ExerciseNotes from "./ExerciseNotes";
import ExerciseCard from "./ExerciseCard";
import "./Workout.css";

// Página de ejecución del entrenamiento.
const Workout = () => {
  const { id } = useParams();
  const { user } = useAuth();
  // Cada entrenamiento tiene su propio progreso, formularios y consultas.
  return <WorkoutSession key={user?.id + ":" + id} id={id} />;
};

const WorkoutSession = ({ id }) => {
  const [attempt, setAttempt] = useState(0);
  const execution = useWorkoutExecution(id);
  const { session, accept, busy, pending, unresolved } = execution;

  // ========================================
  // 2. ESTADOS DEL COMPONENTE
  // ========================================

  // Almacenamos el entrenamiento completo.
  const [workout, setWorkout] = useState(null);

  // Controlamos el estado de carga.
  const [loading, setLoading] = useState(true);

  // Almacenamos los posibles errores.
  const [error, setError] = useState(null);

  const [references, setReferences] = useState(null);
  const [referenceError, setReferenceError] = useState(false);
  const [referenceAttempt, setReferenceAttempt] = useState(0);

  // La consulta histórica es independiente de los cambios en la ejecución activa.
  useEffect(() => {
    let ignore = false;
    queueMicrotask(async () => {
      if (ignore) return;
      try {
        const data = await getWorkoutReferences(id);
        if (!ignore) setReferences(data);
      } catch {
        if (!ignore) setReferenceError(true);
      }
    });
    return () => { ignore = true; };
  }, [id, referenceAttempt]);

  const sessionUuid = session?.sessionUuid;
  const blocked = Boolean(busy || unresolved || execution.editing || !session?.canWrite);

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
          setWorkout({ ...workoutData, prescription: progressData.prescription, prescriptionCycle: progressData.prescriptionCycle });

          if (progressData.activeSession) accept(progressData.activeSession);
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
    queueMicrotask(() => { if (!ignore) loadWorkout(); });

    // Limpieza del efecto.
    return () => {
      ignore = true;
    };
  }, [id, attempt, accept]);

  const notice = execution.notice && (
    <div className="workout__notice" role="alert">
      <p>{execution.notice}</p>
      {unresolved && (
        <button className="workout__retry" disabled={Boolean(busy || pending)}
          onClick={execution.retry}>Consultar estado</button>
      )}
    </div>
  );

  return (
    <section className="workout" aria-busy={loading}>
      {session && (
        <WorkoutProgress completed={session.completedExercises.length}
          total={workout.workoutExercises.length} percentage={session.progress}>
          <button type="button" className="workout__finish-button"
            disabled={blocked || pending > 0} onClick={execution.requestFinish}>
            {busy ? <LoadingIndicator inline size="sm" message={busy} /> : "Finalizar entrenamiento"}
          </button>
          {notice}
        </WorkoutProgress>
      )}
      {execution.dialog && session && (
        <FinishWorkoutDialog hasNotes={Boolean(session.notes?.length)} progress={session.progress} registered={session.registeredSetCount}
          pending={workout.workoutExercises.filter(item => session.pendingExercises.includes(item.id))
            .map(item => item.exercise.name)}
          onCancel={execution.cancel} onConfirm={execution.confirm} />
      )}
      {!session && notice}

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
          {execution.feedback && <Motivation key={execution.feedback.id} message={execution.feedback.message} />}
          <div className="workout__session">
            {session?.isCompleted && (
              <p className="workout__progress-completed" role="status">
                <CheckCircle aria-hidden="true" /> Todos los ejercicios completados.
              </p>
            )}
            {!sessionUuid ? (
              <button
                type="button"
                className="workout__start-button"
                onClick={execution.start}
                disabled={Boolean(busy || unresolved || workout.plan?.status !== "active")}
              >
                <PlayCircle
                  className="workout__session-icon"
                  aria-hidden="true"
                />

                {busy ? <LoadingIndicator inline size="sm" message={busy} /> : "Iniciar entrenamiento"}
              </button>
            ) : (
              <div className="workout__session-active" role="status">
                <CheckCircle
                  className="workout__session-icon"
                  aria-hidden="true"
                />

                <span>{session.canWrite ? "Entrenamiento en curso" : session.status !== "active" ? "Ejecución cerrada." : "Plan pausado. Reanúdalo para continuar."}</span>
              </div>
            )}
          </div>
          {/* Listado de ejercicios programados. */}
          <section className="workout__exercises">
            <h3 className="workout__exercises-title">
              Ejercicios del entrenamiento
            </h3>

            {referenceError ? (
              <div>
                <p role="alert">No se pudo consultar el historial anterior.</p>
                <button className="workout__retry" type="button" onClick={() => {
                  setReferenceError(false);
                  setReferenceAttempt(n => n + 1);
                }}>Reintentar historial</button>
              </div>
            ) : !references && <LoadingIndicator inline size="sm" message="Consultando historial..." />}
            <div className="workout__exercises-list">
              {/* Enviamos el ejercicio y el identificador de sesión. */}
              {workout.workoutExercises.map((workoutExercise) => (
                <ExerciseCard
                  key={workoutExercise.id}
                  references={references}
                  workoutExercise={{
                    ...workoutExercise,
                    ...(!session || session.cycleNumber === workout.prescriptionCycle
                      ? workout.prescription?.[workoutExercise.id] : {}),
                    ...session?.prescription?.[workoutExercise.id],
                  }}
                  sessionUuid={sessionUuid}
                  onSave={execution.save}
                  correction={execution.correction}
                  blocked={blocked}
                  recoveredSets={session?.registeredSets.filter(
                    (record) =>
                      record.workout_exercise_id === workoutExercise.id,
                  )}
                >
                  {session && <ExerciseNotes
                    saved={session.notes?.find(note => note.workoutExerciseId === workoutExercise.id)?.comment}
                    writable={session.canWrite}
                    disabled={blocked || pending > 0}
                    onDirty={dirty => execution.markDraft(workoutExercise.id, dirty)}
                    onSave={comment => execution.saveNote(workoutExercise.id, comment)}
                  />}
                </ExerciseCard>
              ))}
            </div>
          </section>
        </>
      )}
    </section>
  );
};

export default Workout;
