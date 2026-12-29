import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Dumbbell, CalendarDays, Clock } from "lucide-react";
import { getActivePlan } from "../../../services/plan.service";
import { sportPreviewLocalEnabled, sportPreviewPath } from "../../../utils/sportPreviewLocal";
import LoadingIndicator from "../../LoadingIndicator";
import PlanForm from "./PlanForm";
import "./Home.css";

// Página inicial de TrainFlow.
const Home = () => {
  // ========================================
  // 1. ESTADOS DEL COMPONENTE
  // ========================================

  const [activePlan, setActivePlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);

  // ========================================
  // 2. CONSULTAR EL PLAN ACTIVO
  // ========================================

  useEffect(() => {
    let ignore = false;
    const loadActivePlan = async () => {
      try {
        const data = await getActivePlan();

        if (!ignore) setActivePlan(data);
      } catch (error) {
        if (ignore) return;
        setError(
          error.response?.data?.message ||
            "No se ha podido consultar el plan activo.",
        );
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    loadActivePlan();
    return () => {
      ignore = true;
    };
  }, [attempt]);

  const retry = () => {
    setError(null);
    setLoading(true);
    setAttempt((previous) => previous + 1);
  };

  // ========================================
  // 3. RENDERIZADO DEL COMPONENTE
  // ========================================

  return (
    <section className="home" aria-busy={loading}>
      {/* Presentación de la aplicación. */}
      <div className="home__intro">
        <h2 className="home__title">Tu entrenamiento, tu evolución</h2>

        <p className="home__description">
          Crea un plan de entrenamiento adaptado a tus objetivos.
        </p>
      </div>

      {sportPreviewLocalEnabled && (
        <Link to={sportPreviewPath} className="home__plan-link">
          Previsualizar microciclo V2
        </Link>
      )}

      {/* Mostramos el indicador deportivo mientras consultamos el plan activo. */}
      {loading && (
        <LoadingIndicator
          message="Consultando tu plan de entrenamiento..."
          size="lg"
        />
      )}

      {/* Mensaje de error. */}
      {error && (
        <div className="home__error" role="alert">
          <p>{error}</p>
          <button type="button" className="home__plan-link" onClick={retry}>
            Reintentar consulta
          </button>
        </div>
      )}

      {/* Información del plan activo. */}
      {!loading && !error && activePlan && (
        <article className="home__active-plan">
          <div className="home__plan-header">
            <Dumbbell className="home__plan-icon" aria-hidden="true" />

            <span className="home__plan-status">Plan activo</span>
          </div>

          <h3 className="home__plan-title">{activePlan.name}</h3>

          <div className="home__plan-details">
            <div className="home__plan-detail">
              <CalendarDays className="home__detail-icon" aria-hidden="true" />

              <span>{activePlan.days_per_cycle} días por ciclo</span>
            </div>

            <div className="home__plan-detail">
              <Clock className="home__detail-icon" aria-hidden="true" />

              <span>{activePlan.session_minutes} minutos</span>
            </div>
          </div>

          <Link to="/plan" className="home__plan-link">
            Ver mi plan
          </Link>
        </article>
      )}

      {/* Mostramos el formulario si no existe un plan activo. */}
      {!loading && !error && !activePlan && (
        <div className="home__configuration">
          <h3 className="home__configuration-title">
            Configura tu entrenamiento
          </h3>

          <p className="home__configuration-description">
            Selecciona los parámetros de tu nuevo plan.
          </p>

          {/* Renderizamos el componente hijo. */}
          <PlanForm />
        </div>
      )}
    </section>
  );
};

export default Home;
