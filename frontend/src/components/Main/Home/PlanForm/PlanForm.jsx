import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { createPlan } from "../../../../services/plan.service";
import {
  UserRound,
  Dumbbell,
  Activity,
  CalendarDays,
  Clock,
  Zap,
} from "lucide-react";
import LoadingIndicator from "../../../LoadingIndicator";
import "./PlanForm.css";

// Componente encargado de configurar el entrenamiento.
const PlanForm = () => {
  // ========================================
  // 1. ESTADOS DEL FORMULARIO
  // ========================================

  // Estado que almacena los parámetros seleccionados.
  const [formData, setFormData] = useState({
    gender: "male",
    goal: "strength",
    level: "beginner",
    days_per_cycle: 3,
    session_minutes: 60,
  });

  // Estado de carga durante la generación del plan.
  const [loading, setLoading] = useState(false);

  // Estado para almacenar posibles errores.
  const [error, setError] = useState(null);

  // Hook para navegar entre las páginas.
  const navigate = useNavigate();
  const submitting = useRef(false);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // ========================================
  // 2. ACTUALIZAR LOS CAMPOS
  // ========================================

  const handleChange = (event) => {
    // Recuperamos el nombre y valor del campo.
    const { name, value } = event.target;

    // Convertimos los campos numéricos.
    const parsedValue =
      name === "days_per_cycle" || name === "session_minutes"
        ? Number(value)
        : value;

    // Actualizamos únicamente el campo seleccionado.
    setFormData((previousData) => ({
      ...previousData,
      ...(name === "level" && value === "expert" && previousData.days_per_cycle === 3
        ? { days_per_cycle: 4 } : {}),
      [name]: parsedValue,
    }));
  };

  // ========================================
  // 3. ENVÍO DEL FORMULARIO
  // ========================================

  const handleSubmit = async (event) => {
    // Evitamos la recarga de la página.
    event.preventDefault();

    // Evitamos envíos adicionales durante la carga.
    if (submitting.current) return;
    submitting.current = true;

    // Activamos la carga y limpiamos errores anteriores.
    setLoading(true);
    setError(null);

    try {
      // Enviamos los parámetros al backend.
      await createPlan(formData);

      // Redirigimos al usuario a su plan.
      if (mounted.current) navigate("/plan", { state: { created: true } });
    } catch (error) {
      if (!mounted.current) return;
      // Mostramos el error recibido desde el backend.
      setError(
        error.response?.data?.message ||
          "No se ha podido generar el plan de entrenamiento.",
      );
    } finally {
      // Finalizamos el estado de carga.
      submitting.current = false;
      if (mounted.current) setLoading(false);
    }
  };

  // ========================================
  // 4. RENDERIZADO DEL FORMULARIO
  // ========================================

  return (
    <form className="plan-form" onSubmit={handleSubmit} aria-busy={loading}>
      {/* Selección del sexo. */}
      <fieldset className="plan-form__group" disabled={loading}>
        <legend className="plan-form__label">Sexo</legend>

        <div className="plan-form__options">
          <label className="plan-form__option">
            <input
              className="plan-form__input"
              type="radio"
              name="gender"
              value="male"
              checked={formData.gender === "male"}
              onChange={handleChange}
            />

            <UserRound className="plan-form__icon" aria-hidden="true" />

            <span className="plan-form__option-text">Hombre</span>
          </label>

          <label className="plan-form__option">
            <input
              className="plan-form__input"
              type="radio"
              name="gender"
              value="female"
              checked={formData.gender === "female"}
              onChange={handleChange}
            />

            <UserRound className="plan-form__icon" aria-hidden="true" />

            <span className="plan-form__option-text">Mujer</span>
          </label>
        </div>
      </fieldset>

      {/* Selección de la modalidad. */}
      <fieldset className="plan-form__group" disabled={loading}>
        <legend className="plan-form__label">Modalidad de entrenamiento</legend>

        <div className="plan-form__options">
          <label className="plan-form__option">
            <input
              className="plan-form__input"
              type="radio"
              name="goal"
              value="strength"
              checked={formData.goal === "strength"}
              onChange={handleChange}
            />

            <Dumbbell className="plan-form__icon" aria-hidden="true" />

            <span className="plan-form__option-text">Fuerza</span>
          </label>

          <label className="plan-form__option">
            <input
              className="plan-form__input"
              type="radio"
              name="goal"
              value="hybrid"
              checked={formData.goal === "hybrid"}
              onChange={handleChange}
            />

            <Activity className="plan-form__icon" aria-hidden="true" />

            <span className="plan-form__option-text">Híbrido</span>
          </label>
        </div>
      </fieldset>

      <fieldset className="plan-form__group" disabled={loading}>
        <legend className="plan-form__label">Nivel</legend>
        <div className="plan-form__options">
          {Object.entries({ beginner: "Iniciación", intermediate: "Intermedio", expert: "Experto" }).map(([value,label]) =>
            <label key={value} className="plan-form__option">
              <input className="plan-form__input" type="radio" name="level" value={value}
                checked={formData.level === value} onChange={handleChange} />
              <span className="plan-form__option-text">{label}</span>
            </label>)}
        </div>
      </fieldset>
      <fieldset className="plan-form__group" disabled={loading}>
        <legend className="plan-form__label">Días por ciclo</legend>
        <div className="plan-form__options">
          {[3,4,5,6].filter(n => n !== 3 || formData.level !== "expert").map(n =>
            <label key={n} className="plan-form__option">
              <input className="plan-form__input" type="radio" name="days_per_cycle" value={n}
                checked={formData.days_per_cycle === n} onChange={handleChange} />
              <CalendarDays className="plan-form__icon" aria-hidden="true" />
              <span className="plan-form__option-text">{n} días</span>
            </label>)}
        </div>
      </fieldset>

      {/* Selección de duración de la sesión. */}
      <fieldset className="plan-form__group" disabled={loading}>
        <legend className="plan-form__label">Duración de la sesión</legend>

        <div className="plan-form__options">
          <label className="plan-form__option">
            <input
              className="plan-form__input"
              type="radio"
              name="session_minutes"
              value={60}
              checked={formData.session_minutes === 60}
              onChange={handleChange}
            />

            <Clock className="plan-form__icon" aria-hidden="true" />

            <span className="plan-form__option-text">60 minutos</span>
          </label>

          <label className="plan-form__option">
            <input
              className="plan-form__input"
              type="radio"
              name="session_minutes"
              value={90}
              checked={formData.session_minutes === 90}
              onChange={handleChange}
            />

            <Clock className="plan-form__icon" aria-hidden="true" />

            <span className="plan-form__option-text">90 minutos</span>
          </label>
        </div>
      </fieldset>

      {/* Mostramos los errores recibidos del backend. */}
      {error && (
        <p className="plan-form__error" role="alert">
          {error}
        </p>
      )}

      {/* Botón de envío del formulario. */}
      <button
        type="submit"
        className="plan-form__submit"
        disabled={loading}
        aria-label={loading ? "Generando plan..." : undefined}
      >
        {loading ? (
          <LoadingIndicator inline size="sm" message="Generando plan..." />
        ) : (
          <>
            <Zap className="plan-form__submit-icon" aria-hidden="true" />
            <span className="plan-form__submit-text">Generar mi plan</span>
          </>
        )}
      </button>
    </form>
  );
};

export default PlanForm;
