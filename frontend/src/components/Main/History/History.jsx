import HistoryNotes from "./HistoryNotes";
import { useState, useEffect, useRef } from "react";
import {
  Dumbbell,
  CalendarDays,
  Clock,
  Activity,
  ChevronDown,
} from "lucide-react";

import {
  getPlans,
  getPlanProgress,
} from "../../../services/plan.service";

import LoadingIndicator from "../../LoadingIndicator";
import "./History.css";

// Traducimos los estados de los planes.
const statusLabels = {
  active: "Activo",
  paused: "Pausado",
  completed: "Completado",
  abandoned: "Abandonado",
};

const History = () => {
  // Estados del componente.
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [progress, setProgress] = useState(null);
  const [loadingProgress, setLoadingProgress] = useState(false);
  const [progressError, setProgressError] = useState("");

  const [attempt, setAttempt] = useState(0);
  const progressRequest = useRef(0);

  useEffect(() => {
    let ignore = false;
    const loadPlans = async () => {
      try {
        const data = await getPlans();
        if (!ignore) setPlans(data);
      } catch {
        if (!ignore) setError("No se ha podido recuperar el historial.");
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    loadPlans();
    return () => {
      ignore = true;
      progressRequest.current += 1;
    };
  }, [attempt]);

  const retryHistory = () => {
    setError("");
    setLoading(true);
    setAttempt((previous) => previous + 1);
  };

  // Cada apertura tiene su propia petición, incluso al volver al mismo plan.
  const loadProgress = async (id) => {
    const request = ++progressRequest.current;
    setSelectedPlan(id);
    setProgress(null);
    setProgressError("");
    setLoadingProgress(true);

    try {
      const data = await getPlanProgress(id);
      if (request === progressRequest.current) setProgress(data);
    } catch {
      if (request === progressRequest.current) {
        setProgressError("No se ha podido recuperar el progreso.");
      }
    } finally {
      if (request === progressRequest.current) setLoadingProgress(false);
    }
  };

  const handleViewProgress = (id) => {
    if (selectedPlan === id) {
      progressRequest.current += 1;
      setSelectedPlan(null);
      setLoadingProgress(false);
      return;
    }
    loadProgress(id);
  };

  // Calculamos el número de planes activos.
  const activePlans = plans.filter(
    (plan) => plan.status === "active"
  ).length;

  return (
    <section className="history" aria-busy={loading}>
      <div className="history__header">
        <h2 className="history__title">Historial</h2>

        <p className="history__description">
          Consulta tus entrenamientos y tu evolución.
        </p>
      </div>

      {loading && <LoadingIndicator message="Cargando historial..." />}

      {error && (
        <>
          <p className="history__error" role="alert">{error}</p>
          <button type="button" className="history__button" onClick={retryHistory}>
            Reintentar historial
          </button>
        </>
      )}

      {!loading && !error && (
        <>
          <div className="history__summary">
            <article className="history__stat">
              <Dumbbell size={24} />
              <span>Planes registrados</span>
              <strong>{plans.length}</strong>
            </article>

            <article className="history__stat">
              <Activity size={24} />
              <span>Planes activos</span>
              <strong>{activePlans}</strong>
            </article>
          </div>

          <h3 className="history__subtitle">
            Tus planes de entrenamiento
          </h3>

          {plans.length === 0 && (
            <p>Todavía no tienes planes registrados.</p>
          )}

          <div className="history__plans">
            {plans.map((plan) => (
              <article
                key={plan.id}
                className="history__card"
              >
                <div className="history__card-header">
                  <h3>{plan.name}</h3>

                  <span
                    className={`history__status history__status--${plan.status}`}
                  >
                    {statusLabels[plan.status]}
                  </span>
                </div>

                <div className="history__details">
                  <span>
                    <CalendarDays size={18} />
                    {plan.days_per_cycle} días por ciclo
                  </span>

                  <span>
                    <Clock size={18} />
                    {plan.session_minutes} minutos
                  </span>
                </div>

                <p className="history__date">
                  Creado el{" "}
                  {new Date(plan.created_at).toLocaleDateString(
                    "es-ES"
                  )}
                </p>

                <button
                  type="button"
                  className="history__button"
                  aria-expanded={selectedPlan === plan.id}
                  aria-controls={selectedPlan === plan.id ? "history-progress" : undefined}
                  onClick={() => handleViewProgress(plan.id)}
                >
                  {selectedPlan === plan.id
                    ? "Ocultar progreso"
                    : "Consultar progreso"}

                  <ChevronDown size={18} aria-hidden="true" />
                </button>

                {selectedPlan === plan.id && (
                  <div id="history-progress" className="history__progress" aria-busy={loadingProgress}>
                    {loadingProgress && (
                      <LoadingIndicator inline size="sm" message="Cargando progreso..." />
                    )}
                    {progressError && (
                      <>
                        <p className="history__error" role="alert">{progressError}</p>
                        <button
                          type="button"
                          className="history__button"
                          onClick={() => loadProgress(plan.id)}
                        >
                          Reintentar progreso
                        </button>
                      </>
                    )}
                    {!loadingProgress && !progressError && !progress && (
                      <p>Este plan todavía no tiene datos de progreso.</p>
                    )}
                    {progress && (
                      <>
                        <div className="history__progress-header">
                          <strong>Ciclo {progress.currentCycle}</strong>
                          <span>
                            {progress.completedDays}/
                            {progress.daysPerCycle}
                          </span>
                        </div>

                        <div className="history__progress-bar">
                          <div
                            className="history__progress-fill"
                            style={{
                              width: `${progress.progress}%`,
                            }}
                          />
                        </div>

                        <p>
                          {progress.progress}% del ciclo completado
                        </p>
                        {progress.days?.map(day => <HistoryNotes key={day.id} day={day} />)}
                      </>
                    )}
                  </div>
                )}
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
};

export default History;