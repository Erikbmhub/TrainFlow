import { useEffect, useRef, useState } from "react";
import { Save, CheckCircle, Plus, X, Pencil, Trash2 } from "lucide-react";
import LoadingIndicator from "../../../../LoadingIndicator";
import SetCorrectionDialog from "./SetCorrectionDialog";
import "./SetForm.css";

// ========================================
// 1. CONFIGURACIÓN DE TIPOS DE REGISTRO
// ========================================

const MAX_EXTRA_SETS = 10;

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
    label: "Duración (s)",
    min: 1,
    max: 2147483647,
    step: 1,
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

// La edición admite la precisión histórica del peso y el RPE.
const editConfig = {
  ...fieldConfig,
  weight_kg: { ...fieldConfig.weight_kg, step: 0.01 },
  rpe: { ...fieldConfig.rpe, step: 0.1 },
};

function readMetrics(fields, values, config) {
  return Object.fromEntries(fields.map(field => {
    const value = Number(values[field]);
    const { min, max, label } = config[field];
    if (!values[field].trim() || !Number.isFinite(value) || value < min || value > max)
      throw new Error(`El campo ${label} no es válido.`);
    return [field, value];
  }));
}

const SetInputs = ({ fields, values, onChange, disabled, suggestion, config = fieldConfig }) => (
  <div className="set-form__fields">
    {fields.map((field) => (
      <label key={field} className="set-form__field">
        <span className="set-form__label">
          {config[field].label}
        </span>

        <input
          className="set-form__input"
          type="number"
          name={field}
          placeholder={field === "weight_kg" ? suggestion?.weight : undefined}
          value={values[field]}
          min={config[field].min}
          max={config[field].max}
          step={config[field].step}
          onChange={onChange}
          disabled={disabled}
          required
        />
      </label>
    ))}
  </div>
);

// Componente encargado del registro de series.
const SetForm = ({
  workoutExercise,
  sessionUuid,
  onSave,
  correction,
  blocked,
  recoveredSets,
}) => {
  // ========================================
  // 3. ESTADO DEL FORMULARIO
  // ========================================

  const [formData, setFormData] = useState({
    weight_kg: "",
    reps: "",
    duration_seconds: "",
    distance_meters: "",
    rpe: "",
  });

  // Controlamos la apertura del formulario adicional.
  const [draft, setDraft] = useState(null);
  const [extraSlot, setExtraSlot] = useState(null);

  // Recuperamos los registros confirmados por el servidor.
  const registeredSets = recoveredSets;

  // Número de series programadas.
  const plannedSetCount = workoutExercise.sets;

  // Separamos las series planificadas de las adicionales.
  const plannedSets = registeredSets.filter(
    (record) => record.set_number <= plannedSetCount,
  );

  const extraSets = registeredSets.filter(
    (record) => record.set_number > plannedSetCount,
  );

  // Creamos un conjunto con los números registrados.
  const registeredNumbers = new Set(
    registeredSets.map((record) => record.set_number),
  );

  // Controlamos las peticiones y el montaje del componente.
  const submitting = useRef(false);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Buscamos la primera serie planificada pendiente.
  const nextPlannedSetNumber = Array.from(
    { length: plannedSetCount },
    (_, i) => i + 1,
  ).find((number) => !registeredNumbers.has(number));

  // El ejercicio se completa al registrar todas las planificadas.
  const isCompleted = nextPlannedSetNumber === undefined;

  // Buscamos la primera posición adicional disponible.
  const nextExtraSetNumber = Array.from(
    { length: MAX_EXTRA_SETS },
    (_, i) => plannedSetCount + i + 1,
  ).find((number) => !registeredNumbers.has(number));

  // Comprobamos si podemos añadir una serie adicional.
  const canAddExtraSet =
    isCompleted &&
    nextExtraSetNumber !== undefined &&
    !blocked &&
    !loading &&
    Boolean(sessionUuid);

  // Determinamos si estamos registrando una serie adicional.
  const isExtraMode =
    isCompleted && extraSlot !== null && extraSlot === nextExtraSetNumber;

  // Determinamos el número de la siguiente serie.
  const nextSetNumber = isExtraMode ? nextExtraSetNumber : nextPlannedSetNumber;

  // Mostramos el formulario cuando corresponde.
  const showForm = !isCompleted || isExtraMode;

  // ========================================
  // 4. CAMPOS COMPATIBLES
  // ========================================

  const trackingType = workoutExercise.exercise.tracking_type;
  const fields = trackingFields[trackingType];

  // ========================================
  // 5. GESTIÓN DE LOS INPUTS
  // ========================================

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previousData) => ({
      ...previousData,
      [name]: value,
    }));
  };

  // Abrimos el formulario de una serie adicional.
  const handleAddExtraSet = () => {
    if (!canAddExtraSet || submitting.current) return;

    setError(null);
    setExtraSlot(nextExtraSetNumber);
  };

  // Cancelamos sin realizar peticiones al backend.
  const handleCancelExtraSet = () => {
    if (submitting.current || loading) return;

    setExtraSlot(null);
    setError(null);
  };

  // ========================================
  // 6. VALIDACIÓN DEL TIPO DE REGISTRO
  // ========================================

  if (!fields) {
    return (
      <p className="set-form__error" role="alert">
        Tipo de registro no compatible.
      </p>
    );
  }

  // El RPE continúa siendo obligatorio.
  const visibleFields = [...fields, "rpe"];

  const selected = draft && registeredSets.find(row => row.id === draft.id);
  const openCorrection = (row, deleting) => {
    if (!correction.begin()) return;
    const values = Object.fromEntries(visibleFields.map(field => [field, String(row[field])]));
    setDraft({ id: row.id, values, deleting });
    setError(null);
  };
  const cancelCorrection = () => {
    setDraft(null);
    correction.end();
  };

  // ========================================
  // 7. REGISTRAR UNA SERIE
  // ========================================

  const handleSubmit = async (event) => {
    event.preventDefault();

    // Impedimos registros incompatibles o simultáneos.
    if (
      submitting.current ||
      blocked ||
      !sessionUuid ||
      !showForm ||
      nextSetNumber === undefined
    ) {
      return;
    }

    submitting.current = true;
    setLoading(true);
    setError(null);

    try {
      // Construimos los datos que enviaremos al backend.
      const setData = {
        session_uuid: sessionUuid,
        set_number: nextSetNumber,
      };

      Object.assign(setData, readMetrics(visibleFields, formData, fieldConfig));

      // Registramos la serie mediante el servicio existente.
      await onSave(workoutExercise.id, setData);

      // Cerramos el formulario adicional tras un guardado exitoso.
      if (mounted.current && isExtraMode) {
        setExtraSlot(null);
      }
    } catch (error) {
      if (!mounted.current) return;

      // Conservamos los valores introducidos ante errores.
      if (error.response?.status === 409) setExtraSlot(null);
      setError(
        error.response?.data?.message ||
          error.message ||
          "No se ha podido registrar la serie.",
      );
    } finally {
      submitting.current = false;

      if (mounted.current) {
        setLoading(false);
      }
    }
  };
  // ========================================
  // 8. RENDERIZADO DEL FORMULARIO
  // ========================================

  return (
    <>
      <form className="set-form" onSubmit={handleSubmit} aria-busy={loading}>
      {/* Cabecera del registro. */}
      <h5 className="set-form__title">
        Series realizadas: {plannedSets.length}/{plannedSetCount}
      </h5>

      {/* Solo las series planificadas cuentan para el progreso. */}
      <progress
        className="set-form__progress"
        value={plannedSets.length}
        max={plannedSetCount}
        aria-label="Progreso del ejercicio"
      />

      {/* Mostramos el número de series adicionales. */}
      {extraSets.length > 0 && (
        <p className="set-form__extra-count">
          Series adicionales: {extraSets.length}/{MAX_EXTRA_SETS}
        </p>
      )}

      {/* Tabla de series registradas durante la sesión. */}
      {registeredSets.length > 0 && (
        <div className="set-form__history">
          <table className="set-form__table">
            <thead>
              <tr>
                <th>Serie</th>
                {correction.allowed && <th>Acciones</th>}

                {visibleFields.map((field) => (
                  <th key={field}>{fieldConfig[field].label}</th>
                ))}
              </tr>
            </thead>

            <tbody>
              {[...registeredSets]
                .sort((a, b) => a.set_number - b.set_number)
                .map((registeredSet) => {
                  // Identificamos las series adicionales.
                  const isExtra = registeredSet.set_number > plannedSetCount;

                  return (
                    <tr
                      key={registeredSet.id}
                      className={isExtra ? "set-form__extra-row" : undefined}
                    >
                      <td>
                        <div className="set-form__series-number">
                          <CheckCircle
                            className="set-form__check-icon"
                            aria-hidden="true"
                          />

                          {registeredSet.set_number}

                          {/* Distintivo de serie adicional. */}
                          {isExtra && (
                            <span className="set-form__extra-badge">Extra</span>
                          )}
                        </div>
                      </td>

                      {correction.allowed && (
                        <td>
                          <div className="set-form__actions">
                            <button type="button" disabled={correction.disabled}
                              aria-label={`Editar serie ${registeredSet.set_number}`}
                              onClick={() => openCorrection(registeredSet, false)}>
                              <Pencil size={18} aria-hidden="true" />
                            </button>
                            <button type="button" disabled={correction.disabled}
                              aria-label={`Eliminar serie ${registeredSet.set_number}`}
                              onClick={() => openCorrection(registeredSet, true)}>
                              <Trash2 size={18} aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      )}

                      {/* Mostramos los campos compatibles. */}
                      {visibleFields.map((field) => (
                        <td key={field}>
                          {Number(registeredSet[field])}
                        </td>
                      ))}
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      )}

      {/* El cumplimiento no depende de las series adicionales. */}
      {isCompleted && (
        <p className="set-form__completed" role="status">
          Ejercicio completado.
        </p>
      )}

      {/* Formulario de la siguiente serie. */}
      {showForm && (
        <>
          <p className="set-form__set-number">
            {isExtraMode
              ? `Registrar serie adicional ${nextSetNumber - plannedSetCount}`
              : `Registrar serie ${nextSetNumber}`}
          </p>

          {workoutExercise.suggestion && visibleFields.includes("weight_kg") && (
            <div className="exercise-card__notes">
              <p>{workoutExercise.suggestion.reason}. Peso orientativo según tu material.</p>
              <button type="button" disabled={loading || blocked || !sessionUuid}
                onClick={() => handleChange({ target: { name: "weight_kg", value: String(workoutExercise.suggestion.weight) } })}>
                Usar {workoutExercise.suggestion.weight} kg
              </button>
            </div>
          )}
          <SetInputs fields={visibleFields} suggestion={workoutExercise.suggestion} values={formData} onChange={handleChange} disabled={loading || blocked} />

          {/* Botón de registro. */}
          <button
            type="submit"
            className="set-form__submit"
            disabled={loading || blocked || !sessionUuid}
            aria-label={loading ? "Guardando serie..." : undefined}
          >
            {loading ? (
              <LoadingIndicator inline size="sm" message="Guardando serie..." />
            ) : (
              <>
                <Save className="set-form__submit-icon" aria-hidden="true" />

                <span>
                  {isExtraMode ? "Guardar serie adicional" : "Guardar serie"}
                </span>
              </>
            )}
          </button>

          {/* Cancelación del registro adicional. */}
          {isExtraMode && (
            <button
              type="button"
              className="set-form__cancel-extra"
              onClick={handleCancelExtraSet}
              disabled={loading}
            >
              <X className="set-form__action-icon" aria-hidden="true" />

              <span>Cancelar</span>
            </button>
          )}
        </>
      )}

      {/* Botón para añadir nuevas series. */}
      {isCompleted && !isExtraMode && nextExtraSetNumber !== undefined && (
        <button
          type="button"
          className="set-form__add-extra"
          onClick={handleAddExtraSet}
          disabled={!canAddExtraSet}
        >
          <Plus className="set-form__action-icon" aria-hidden="true" />

          <span>Añadir serie</span>
        </button>
      )}

      {/* Avisamos cuando se alcanza el máximo permitido. */}
      {isCompleted && nextExtraSetNumber === undefined && (
        <p className="set-form__extra-limit">
          Has alcanzado el máximo de {MAX_EXTRA_SETS} series adicionales.
        </p>
      )}

      {/* Errores durante el registro. */}
      {error && (
        <p className="set-form__error" role="alert">
          {error}
        </p>
      )}
      </form>
      {selected && (
        <SetCorrectionDialog
          title={`${draft.deleting ? "Eliminar" : "Editar"} serie ${selected.set_number} · ${workoutExercise.exercise.name}`}
          deleting={draft.deleting}
          checking={correction.unresolved}
          onClose={cancelCorrection}
          onConfirm={() => correction.submit(draft.id, draft.deleting ? null
            : readMetrics(visibleFields, draft.values, editConfig))}
        >
          <p>Valores actuales: {visibleFields.map(field =>
            `${editConfig[field].label}: ${Number(selected[field])}`).join(" · ")}</p>
          {draft.deleting ? (
            <p>¿Eliminar esta serie? Las demás conservarán su número.</p>
          ) : (
            <SetInputs fields={visibleFields} config={editConfig} values={draft.values}
              onChange={({ target }) => setDraft({ ...draft,
                values: { ...draft.values, [target.name]: target.value } })} />
          )}
        </SetCorrectionDialog>
      )}
    </>
  );
};

export default SetForm;
