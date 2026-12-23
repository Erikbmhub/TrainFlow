import Motivation from "../Workout/Motivation";
import { useState, useEffect, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Dumbbell,
  CalendarDays,
  Clock,
  PauseCircle,
  PlayCircle,
} from "lucide-react";
import {
  getActivePlan,
  getPlanById,
  getPlans,
  updatePlanStatus,
  getPlanProgress,
} from "../../../services/plan.service";
import LoadingIndicator from "../../LoadingIndicator";
import WorkoutCard from "./WorkoutCard";
import "./Plan.css";

// Página de gestión del plan de entrenamiento.
const Plan = () => {
  // ========================================
  // 1. ESTADOS DEL COMPONENTE
  // ========================================

  // Almacenamos el detalle completo del plan.
  const [plan, setPlan] = useState(null);

  // Controlamos el estado de carga.
  const [loading, setLoading] = useState(true);

  // Almacenamos posibles errores.
  const [error, setError] = useState(null);

  const [pendingId, setPendingId] = useState(null);
  const updating = pendingId !== null;
  const [actionError, setActionError] = useState(null);
  const [pausedPlans, setPausedPlans] = useState([]);
  const [planProgress, setPlanProgress] = useState(null);
  const writing = useRef(false);
  const mounted = useRef(false);
  const { state } = useLocation();
  const navigate = useNavigate();
  const [query, setQuery] = useState(() => ({
    confirmation: state?.created ? "Plan generado." : state?.workoutConfirmation ?? "",
    workoutProgress: state?.workoutProgress,
    workoutConfirmation: state?.workoutConfirmation,
  }));

  // Consumimos el aviso para que no reaparezca al recargar o volver con el historial.
  useEffect(() => {
    if (state?.created || state?.workoutConfirmation) navigate("/plan", { replace: true, state: null });
  }, [navigate, state]);

  // Las consultas posteriores a una escritura nunca repiten el cambio de estado.
  useEffect(() => {
    mounted.current = true;
    let ignore = false;

    const loadPlan = async () => {
      try {
        // Tras un PATCH conocemos el plan activo o su ausencia.
        const active = query.active === undefined ? await getActivePlan() : query.active;
        if (ignore) return;

        if (active) {
          const [detail, progress] = await Promise.all([
            getPlanById(active.id),
            query.workoutProgress?.planId === active.id ? query.workoutProgress : getPlanProgress(active.id),
          ]);
          if (ignore) return;
          setPlan(detail);
          setPlanProgress(progress);
          setPausedPlans([]);
        } else {
          const plans = await getPlans();
          if (ignore) return;
          setPausedPlans(plans.filter((item) => item.status === "paused"));
          setPlan(null);
          setPlanProgress(null);
        }
      } catch (error) {
        if (ignore) return;
        setError(query.confirmation
          ? query.confirmation + " No se ha podido actualizar la vista."
          : error.response?.data?.message || "No se ha podido consultar el plan.");
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    queueMicrotask(() => { if (!ignore) loadPlan(); });
    return () => {
      ignore = true;
      mounted.current = false;
    };
  }, [query]);

  const retry = () => {
    setError(null);
    setLoading(true);
    setQuery({ confirmation: query.confirmation });
  };

  const changeStatus = async (id, status) => {
    if (writing.current || loading) return;
    const pausing = status === "paused";
    if (pausing && !window.confirm("¿Seguro que quieres pausar tu plan de entrenamiento?")) {
      return;
    }

    writing.current = true;
    setPendingId(id);
    setActionError(null);
    try {
      await updatePlanStatus(id, status);
      if (!mounted.current) return;
      setLoading(true);
      setQuery({
        active: pausing ? null : { id },
        confirmation: pausing ? "Plan pausado." : "Plan reanudado.",
      });
    } catch (error) {
      if (!mounted.current) return;
      setActionError(error.response?.data?.message ||
        "No se ha podido confirmar el cambio de estado del plan.");
    } finally {
      writing.current = false;
      if (mounted.current) setPendingId(null);
    }
  };

  return (
    <section className="plan" aria-busy={loading}>
      {/* Cabecera de la página. */}
      <div className="plan__header">
        <h2 className="plan__title">Mi plan</h2>

        <p className="plan__description">
          Consulta y gestiona tu plan de entrenamiento.
        </p>
      </div>

      {!loading && !error && query.workoutConfirmation && <Motivation duration={3000} message={query.workoutConfirmation} />}
      {/* Estado de carga. */}
      {loading && (
        <LoadingIndicator message="Consultando tu plan..." />
      )}

      {/* Mensaje de error. */}
      {error && (
        <div className="plan__error" role="alert">
          <p>{error}</p>
          <button type="button" className="plan__empty-link" onClick={retry}>
            Reintentar consulta
          </button>
        </div>
      )}
      {/* Error durante las acciones sobre un plan. */}
      {actionError && (
        <div className="plan__error" role="alert">
          <p>{actionError}</p>
        </div>
      )}

      {/* No existe un plan activo. */}
      {!loading && !error && !plan && (
        <>
          <div className="plan__empty">
            <h3 className="plan__empty-title">No tienes un plan activo</h3>

            <p className="plan__empty-description">
              Crea un entrenamiento o recupera uno anterior.
            </p>

            {!updating && (
              <Link to="/" className="plan__empty-link">
                Crear un plan
              </Link>
            )}
          </div>

          {/* Listado de planes pausados. */}
          {pausedPlans.length > 0 && (
            <section className="plan__paused">
              <h3 className="plan__paused-title">Planes pausados</h3>

              <div className="plan__paused-list">
                {/* Recorremos los planes disponibles. */}
                {pausedPlans.map((item) => (
                  <article key={item.id} className="plan__paused-card">
                    <span className="plan__paused-status">Plan pausado</span>

                    <h4 className="plan__paused-name">{item.name}</h4>

                    <div className="plan__details">
                      <div className="plan__detail">
                        <CalendarDays
                          className="plan__detail-icon"
                          aria-hidden="true"
                        />

                        <span>{item.days_per_cycle} días por ciclo</span>
                      </div>

                      <div className="plan__detail">
                        <Clock
                          className="plan__detail-icon"
                          aria-hidden="true"
                        />

                        <span>{item.session_minutes} minutos</span>
                      </div>
                    </div>

                    {/* Reactivamos el plan seleccionado. */}
                    <button
                      type="button"
                      className="plan__resume-button"
                      onClick={() => changeStatus(item.id, "active")}
                      disabled={updating}
                      aria-busy={pendingId === item.id}
                      aria-label={pendingId === item.id ? "Reanudando plan..." : undefined}
                    >
                      {pendingId === item.id ? (
                        <LoadingIndicator inline size="sm" message="Reanudando plan..." />
                      ) : (
                        <>
                          <PlayCircle className="plan__action-icon" aria-hidden="true" />
                          <span>Reanudar plan</span>
                        </>
                      )}
                    </button>
                  </article>
                ))}
              </div>
            </section>
          )}
        </>
      )}
      {/* Información del plan activo. */}
      {!loading && !error && plan && (
        <>
          <article className="plan__summary">
            <div className="plan__summary-header">
              <Dumbbell className="plan__summary-icon" aria-hidden="true" />

              <span className="plan__status">Plan activo</span>
            </div>

            <h3 className="plan__name">{plan.name}</h3>

            <div className="plan__details">
              <div className="plan__detail">
                <CalendarDays
                  className="plan__detail-icon"
                  aria-hidden="true"
                />

                <span>{plan.days_per_cycle} días por ciclo</span>
              </div>

              <div className="plan__detail">
                <Clock className="plan__detail-icon" aria-hidden="true" />

                <span>{plan.session_minutes} minutos</span>
              </div>
            </div>
          </article>
          {planProgress?.program && <section aria-label="Programa de entrenamiento">
            <h3>Semana deportiva {planProgress.currentCycle} de 12 · Bloque {planProgress.program.block}</h3>
            <p>{planProgress.program.phase} · RPE de fuerza {planProgress.program.strengthRpe}/10</p>
            <progress aria-label="Avance del programa" max={12 * plan.days_per_cycle}
              value={(planProgress.currentCycle - 1) * plan.days_per_cycle + planProgress.advancedDays} />
            {planProgress.program.deload && <p>Reduce el volumen y el esfuerzo esta semana.</p>}
            {planProgress.program.recentEffort && <p>Has entrenado en las últimas 24 horas. Revisa tu recuperación antes de continuar.</p>}
            <p>Descansa entre esfuerzos intensos y antes de repetir impactos. El ciclo espera a que te recuperes.</p>
          </section>}
          {/* Progreso del ciclo deportivo actual. */}
          {planProgress && (
            <article className="plan__progress">
              {/* Cabecera del ciclo. */}
              <div className="plan__progress-header">
                <h3 className="plan__progress-title">
                  Ciclo {planProgress.currentCycle}
                </h3>

                <span className="plan__progress-count">
                  {planProgress.advancedDays ?? planProgress.completedDays}/{planProgress.daysPerCycle} días avanzados
                </span>
              </div>

              {/* Barra de progreso del ciclo. */}
              <progress
                className="plan__progress-bar"
                value={planProgress.progress}
                max={100}
                aria-label="Progreso del ciclo deportivo"
              />

              {/* Avance del ciclo, incluidos los cierres parciales. */}
              <p className="plan__progress-percentage">
                {planProgress.progress}% de avance del ciclo
              </p>

              {/* Identificamos el siguiente entrenamiento. */}
              <p className="plan__next-workout">
                Siguiente entrenamiento: día {planProgress.nextDay}
              </p>
            </article>
          )}
          {/* Listado de entrenamientos del plan. */}
          <section className="plan__workouts">
            <h3 className="plan__workouts-title">Tus entrenamientos</h3>

            <div className="plan__workouts-list">
              {/* Recorremos los entrenamientos del ciclo actual. */}
              {plan.workouts.map((workout) => (
                <WorkoutCard
                  key={workout.id}
                  workout={workout}
                  planProgress={planProgress}
                />
              ))}
            </div>
          </section>

          {/* Acciones sobre el plan activo. */}
          <div className="plan__actions">
            {/* Botón para pausar el entrenamiento. */}
            <button
              type="button"
              className="plan__pause-button"
              onClick={() => changeStatus(plan.id, "paused")}
              aria-busy={updating}
              aria-label={updating ? "Pausando plan..." : undefined}
              disabled={updating}
            >
              {updating ? (
                <LoadingIndicator inline size="sm" message="Pausando plan..." />
              ) : (
                <>
                  <PauseCircle className="plan__action-icon" aria-hidden="true" />
                  <span>Pausar plan</span>
                </>
              )}
            </button>
          </div>
        </>
      )}
    </section>
  );
};

export default Plan;
