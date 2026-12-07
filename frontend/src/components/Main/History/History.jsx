import { useState, useEffect } from "react";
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

  // Recuperamos los planes al montar el componente.
  useEffect(() => {
    const loadPlans = async () => {
      try {
        const data = await getPlans();
        setPlans(data);
      } catch {
        setError("No se ha podido recuperar el historial.");
      } finally {
        setLoading(false);
      }
    };

    loadPlans();
  }, []);

  // Consultamos el progreso del plan seleccionado.
  const handleViewProgress = async (id) => {
    if (selectedPlan === id) {
      setSelectedPlan(null);
      setProgress(null);
      return;
    }

    setSelectedPlan(id);
    setProgress(null);
    setProgressError("");
    setLoadingProgress(true);

    try {
      const data = await getPlanProgress(id);
      setProgress(data);
    } catch {
      setProgressError("No se ha podido recuperar el progreso.");
    } finally {
      setLoadingProgress(false);
    }
  };

  // Calculamos el número de planes activos.
  const activePlans = plans.filter(
    (plan) => plan.status === "active"
  ).length;

  return (
    <section className="history">
      <div className="history__header">
        <h2 className="history__title">Historial</h2>

        <p className="history__description">
          Consulta tus entrenamientos y tu evolución.
        </p>
      </div>

      {loading && <p>Cargando historial...</p>}

      {error && <p className="history__error">{error}</p>}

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
                  disabled={loadingProgress}
                  onClick={() => handleViewProgress(plan.id)}
                >
                  {selectedPlan === plan.id
                    ? "Ocultar progreso"
                    : "Consultar progreso"}

                  <ChevronDown size={18} />
                </button>

                {selectedPlan === plan.id && (
                  <div className="history__progress">
                    {loadingProgress && <p>Cargando progreso...</p>}

                    {progressError && (
                      <p className="history__error">
                        {progressError}
                      </p>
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