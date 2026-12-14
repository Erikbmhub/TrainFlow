import { useEffect, useRef, useState } from "react";
import { Save, CheckCircle } from "lucide-react";
import { registerSet } from "../../../../../services/workout.service";
import LoadingIndicator from "../../../../LoadingIndicator";
import "./SetForm.css";
// ========================================
// 1. CONFIGURACIÓN DE TIPOS DE REGISTRO
// ========================================

const trackingFields = {
  weight_reps: ["weight_kg", "reps"],
  reps: ["reps"],
  time: ["duration_seconds"],
  distance: ["distance_meters"],
  distance_time: ["distance_meters", "duration_seconds"],
  weight_distance: ["weight_kg", "distance_meters"],
  weight_time: ["weight_kg", "duration_seconds"],
  weight_distance_time: ["weight_kg", "distance_meters", "duration_seconds"],
};

// ========================================
// 2. CONFIGURACIÓN DE LOS INPUTS
// ========================================

// Definimos las características de cada campo.
const fieldConfig = {
  weight_kg: {
    label: "Peso (kg)",
    min: 0,
    max: 9999.99,
    step: 0.05,
  },
  reps: {
    label: "Repeticiones",
    min: 0,
    max: 2147483647,
    step: 1,
  },
  duration_seconds: {
    label: "Duración (min)",
    min: 0.5,
    max: 35791394,
    step: 0.5,
  },
  distance_meters: {
    label: "Distancia (m)",
    min: 0,
    max: 2147483647,
    step: 1,
  },
  rpe: {
    label: "RPE real",
    min: 1,
    max: 10,
    step: 0.5,
  },
};

// Componente encargado del registro de series.
const SetForm = ({
  workoutExercise,
  sessionUuid,
  onExerciseCompleted,
  recoveredSets,
}) => {
  // ========================================
  // 3. ESTADO DEL FORMULARIO
  // ========================================

  // Almacenamos los valores introducidos.
  const [formData, setFormData] = useState({
    weight_kg: "",
    reps: "",
    duration_seconds: "",
    distance_meters: "",
    rpe: "",
  });

  // Inicializamos las series con los registros recuperados.
  const [registeredSets, setRegisteredSets] = useState(() =>
    [...(recoveredSets ?? [])].sort((a, b) => a.set_number - b.set_number),
  );

  // Controlamos la carga durante el registro.
  const submitting = useRef(false);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const [loading, setLoading] = useState(false);

  // Almacenamos posibles errores.
  const [error, setError] = useState(null);

  // Calculamos el número de la siguiente serie.
  const nextSetNumber = registeredSets.length + 1;

  // Comprobamos si hemos realizado todas las series.
  const isCompleted = registeredSets.length >= workoutExercise.sets;

  // ========================================
  // 4. CAMPOS COMPATIBLES
  // ========================================

  // Recuperamos el tipo de registro.
  const trackingType = workoutExercise.exercise.tracking_type;

  // Obtenemos los campos compatibles.
  const fields = trackingFields[trackingType];

  // ========================================
  // 5. GESTIÓN DE LOS INPUTS
  // ========================================

  const handleChange = (event) => {
    // Recuperamos el nombre y valor del input.
    const { name, value } = event.target;

    // Actualizamos únicamente el campo modificado.
    setFormData((previousData) => ({
      ...previousData,
      [name]: value,
    }));
  };

  // ========================================
  // 6. VALIDACIÓN DEL TIPO DE REGISTRO
  // ========================================

  // Impedimos mostrar un formulario incompatible.
  if (!fields) {
    return (
      <p className="set-form__error" role="alert">
        Tipo de registro no compatible.
      </p>
    );
  }

  // Añadimos el RPE a todos los tipos de registro.
  const visibleFields = [...fields, "rpe"];

  // ========================================
  // 7. REGISTRAR UNA SERIE
  // ========================================

  const handleSubmit = async (event) => {
    // Evitamos la recarga de la página.
    event.preventDefault();

    // Comprobamos que podemos registrar una serie.
    if (submitting.current || !sessionUuid || isCompleted) return;
    submitting.current = true;

    // Activamos la carga y limpiamos los errores.
    setLoading(true);
    setError(null);

    let response;
    try {
      // Creamos el objeto que enviaremos al backend.
      const setData = {
        session_uuid: sessionUuid,
        set_number: nextSetNumber,
      };

      // Recorremos únicamente los campos compatibles.
      for (const field of visibleFields) {
        // Recuperamos el valor introducido.
        const rawValue = formData[field];

        // Comprobamos que el campo no esté vacío.
        if (rawValue.trim() === "") {
          throw new Error(
            `El campo ${fieldConfig[field].label} es obligatorio.`,
          );
        }

        // Convertimos el string a número.
        const value = Number(rawValue);

        // Comprobamos los límites permitidos.
        if (
          !Number.isFinite(value) ||
          value < fieldConfig[field].min ||
          value > fieldConfig[field].max
        ) {
          throw new Error(`El campo ${fieldConfig[field].label} no es válido.`);
        }

        // Convertimos los minutos a segundos.
        setData[field] = field === "duration_seconds" ? value * 60 : value;
      }

      // Registramos la serie mediante POST.
      response = await registerSet(workoutExercise.id, setData);
    } catch (error) {
      if (!mounted.current) return;
      // Mostramos los errores de validación o del backend.
      setError(
        error.response?.data?.message ||
          error.message ||
          "No se ha podido registrar la serie.",
      );
      return;
    } finally {
      submitting.current = false;
      if (mounted.current) setLoading(false);
    }

    // El POST ya devuelve la serie confirmada. El historial se consulta por separado.
    if (!mounted.current) return;
    const updatedSets = [...registeredSets, response.exerciseHistory];
    setRegisteredSets(updatedSets);
    if (updatedSets.length >= workoutExercise.sets) {
      onExerciseCompleted(workoutExercise.id);
    }
  };

  // ========================================
  // 8. RENDERIZADO DEL FORMULARIO
  // ========================================

  return (
    <form className="set-form" onSubmit={handleSubmit} aria-busy={loading}>
      {/* Cabecera del registro. */}
      <h5 className="set-form__title">
        Series realizadas: {registeredSets.length}/{workoutExercise.sets}
      </h5>
      {/* Barra de progreso del ejercicio. */}
      <progress
        className="set-form__progress"
        value={registeredSets.length}
        max={workoutExercise.sets}
        aria-label="Progreso del ejercicio"
      />
      {/* Tabla de series registradas durante la sesión. */}
      {registeredSets.length > 0 && (
        <div className="set-form__history">
          <table className="set-form__table">
            {/* Cabecera dinámica de la tabla. */}
            <thead>
              <tr>
                <th>Serie</th>

                {visibleFields.map((field) => (
                  <th key={field}>{fieldConfig[field].label}</th>
                ))}
              </tr>
            </thead>

            {/* Datos de las series guardadas. */}
            <tbody>
              {registeredSets.map((registeredSet) => (
                <tr key={registeredSet.id}>
                  <td>
                    <div className="set-form__series-number">
                      <CheckCircle
                        className="set-form__check-icon"
                        aria-hidden="true"
                      />

                      {registeredSet.set_number}
                    </div>
                  </td>

                  {/* Mostramos los campos compatibles. */}
                  {visibleFields.map((field) => (
                    <td key={field}>
                      {field === "duration_seconds"
                        ? Number(registeredSet[field]) / 60
                        : Number(registeredSet[field])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {/* Formulario de la siguiente serie. */}
      {!isCompleted && (
        <>
          <p className="set-form__set-number">
            Registrar serie {nextSetNumber}
          </p>

          <div className="set-form__fields">
            {/* Generamos los inputs compatibles. */}
            {visibleFields.map((field) => (
              <label key={field} className="set-form__field">
                <span className="set-form__label">
                  {fieldConfig[field].label}
                </span>

                <input
                  className="set-form__input"
                  type="number"
                  name={field}
                  value={formData[field]}
                  min={fieldConfig[field].min}
                  max={fieldConfig[field].max}
                  step={fieldConfig[field].step}
                  onChange={handleChange}
                  disabled={loading}
                  required
                />
              </label>
            ))}
          </div>

          {/* Botón de registro. */}
          <button
            type="submit"
            className="set-form__submit"
            disabled={loading || !sessionUuid}
            aria-label={loading ? "Guardando serie..." : undefined}
          >
            {loading ? (
              <LoadingIndicator inline size="sm" message="Guardando serie..." />
            ) : (
              <>
                <Save className="set-form__submit-icon" aria-hidden="true" />
                <span>Guardar serie</span>
              </>
            )}
          </button>
        </>
      )}

      {/* Ejercicio completado. */}
      {isCompleted && (
        <p className="set-form__completed" role="status">
          Ejercicio completado.
        </p>
      )}

      {/* Errores durante el registro. */}
      {error && (
        <p className="set-form__error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
};
export default SetForm;
