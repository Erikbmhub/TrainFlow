import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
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

  // Controlamos la carga durante el cambio de estado.
  const [updating, setUpdating] = useState(false);

  // Almacenamos errores durante la actualización.
  const [actionError, setActionError] = useState(null);

  // Almacenamos los planes que están pausados.
  const [pausedPlans, setPausedPlans] = useState([]);

  // Almacenamos el progreso del ciclo deportivo.
  const [planProgress, setPlanProgress] = useState(null);

  // ========================================
  // 2. RECUPERAR LOS PLANES PAUSADOS
  // ========================================

  const loadPausedPlans = useCallback(async () => {
    try {
      // Recuperamos todos los planes del backend.
      const plans = await getPlans();

      // Filtramos únicamente los planes pausados.
      const paused = plans.filter((item) => item.status === "paused");

      // Guardamos el array resultante.
      setPausedPlans(paused);
    } catch (error) {
      // Propagamos el error a la función que llama.
      console.error("Error al recuperar los planes pausados:", error.message);

      throw error;
    }
  }, []);
  // ========================================
  // 3. RECUPERAR EL PLAN ACTIVO
  // ========================================

  useEffect(() => {
    const loadPlan = async () => {
      try {
        // Recuperamos el plan activo.
        const activePlan = await getActivePlan();

        // Comprobamos si existe un plan activo.
        if (!activePlan) {
          setPlan(null);
          setPlanProgress(null);

          // Recuperamos los planes pausados.
          await loadPausedPlans();

          return;
        }

        // Recuperamos el plan completo y su progreso.
        const [planDetail, progressData] = await Promise.all([
          getPlanById(activePlan.id),
          getPlanProgress(activePlan.id),
        ]);

        // Almacenamos el plan y el progreso del ciclo.
        setPlan(planDetail);
        setPlanProgress(progressData);
      } catch (error) {
        // Gestionamos los posibles errores.
        setError(
          error.response?.data?.message ||
            "No se ha podido recuperar el plan de entrenamiento.",
        );
      } finally {
        // Finalizamos el estado de carga.
        setLoading(false);
      }
    };

    // Ejecutamos la función asíncrona.
    loadPlan();
  }, [loadPausedPlans]);

  // ========================================
  // 4. PAUSAR EL PLAN ACTIVO
  // ========================================

  const handlePausePlan = async () => {
    // Evitamos peticiones adicionales o sin plan.
    if (updating || !plan) return;

    // Solicitamos confirmación antes de pausar.
    const confirmed = window.confirm(
      "¿Seguro que quieres pausar tu plan de entrenamiento?",
    );

    // Si el usuario cancela, finalizamos la función.
    if (!confirmed) return;

    // Activamos la carga y limpiamos errores.
    setUpdating(true);
    setActionError(null);

    try {
      // Actualizamos el estado del plan en PostgreSQL.
      await updatePlanStatus(plan.id, "paused");

      // Dejamos de mostrar el plan como activo.
      setPlan(null);

      // Limpiamos el progreso del plan mostrado.
      setPlanProgress(null);

      // Recuperamos la lista actualizada de planes pausados.
      await loadPausedPlans();
    } catch (error) {
      // Mostramos el error de la actualización.
      setActionError(
        error.response?.data?.message ||
          "No se ha podido pausar el plan de entrenamiento.",
      );
    } finally {
      // Finalizamos el estado de actualización.
      setUpdating(false);
    }
  };
  // ========================================
  // 5. REACTIVAR UN PLAN PAUSADO
  // ========================================

  const handleResumePlan = async (id) => {
    // Evitamos peticiones adicionales o si ya hay un plan activo.
    if (updating || plan) return;

    // Activamos la carga y limpiamos errores.
    setUpdating(true);
    setActionError(null);

    try {
      // Reactivamos el plan seleccionado en PostgreSQL.
      await updatePlanStatus(id, "active");

      // Recuperamos el plan reactivado y su progreso.
      const [planDetail, progressData] = await Promise.all([
        getPlanById(id),
        getPlanProgress(id),
      ]);

      // Restauramos el plan y su progreso.
      setPlan(planDetail);
      setPlanProgress(progressData);

      // Eliminamos el plan reactivado del array de pausados.
      setPausedPlans((previousPlans) =>
        previousPlans.filter((item) => item.id !== id),
      );
    } catch (error) {
      // Mostramos los errores de la operación.
      setActionError(
        error.response?.data?.message ||
          "No se ha podido recuperar el plan. Recarga la página para comprobar su estado.",
      );
    } finally {
      // Finalizamos el estado de actualización.
      setUpdating(false);
    }
  };

  // ========================================
  // 6. RENDERIZADO DEL COMPONENTE
  // ========================================

  return (
    <section className="plan">
      {/* Cabecera de la página. */}
      <div className="plan__header">
        <h2 className="plan__title">Mi plan</h2>

        <p className="plan__description">
          Consulta y gestiona tu plan de entrenamiento.
        </p>
      </div>

      {/* Estado de carga. */}
      {loading && (
        <div className="plan__loading" role="status">
          <p>Consultando tu entrenamiento...</p>
        </div>
      )}

      {/* Mensaje de error. */}
      {error && (
        <div className="plan__error" role="alert">
          <p>{error}</p>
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
                      onClick={() => handleResumePlan(item.id)}
                      disabled={updating}
                    >
                      <PlayCircle
                        className="plan__action-icon"
                        aria-hidden="true"
                      />

                      <span>Reanudar plan</span>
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
          {/* Progreso del ciclo deportivo actual. */}
          {planProgress && (
            <article className="plan__progress">
              {/* Cabecera del ciclo. */}
              <div className="plan__progress-header">
                <h3 className="plan__progress-title">
                  Ciclo {planProgress.currentCycle}
                </h3>

                <span className="plan__progress-count">
                  {planProgress.completedDays}/{planProgress.daysPerCycle}
                </span>
              </div>

              {/* Barra de progreso del ciclo. */}
              <progress
                className="plan__progress-bar"
                value={planProgress.progress}
                max={100}
                aria-label="Progreso del ciclo deportivo"
              />

              {/* Porcentaje completado. */}
              <p className="plan__progress-percentage">
                {planProgress.progress}% del ciclo completado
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
              onClick={handlePausePlan}
              disabled={updating}
            >
              <PauseCircle className="plan__action-icon" aria-hidden="true" />

              <span>{updating ? "Pausando plan..." : "Pausar plan"}</span>
            </button>
          </div>
        </>
      )}
    </section>
  );
};

export default Plan;
