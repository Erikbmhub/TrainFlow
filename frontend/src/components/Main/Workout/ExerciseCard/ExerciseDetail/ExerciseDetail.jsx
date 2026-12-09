
import { useEffect, useRef } from "react";
import {
  getMuscleLabel,
  getEquipmentLabel,
  getCategoryLabel,
  getMovementLabel,
} from "../../../../../utils/exerciseLabels";
import "./ExerciseDetail.css";

// Componente que muestra los detalles del ejercicio.
const ExerciseDetail = ({ exercise, onClose }) => {
  // ========================================
  // 1. REFERENCIA Y APERTURA DEL MODAL
  // ========================================

  // Referencia al elemento dialog.
  const dialogRef = useRef(null);

  // Abrimos la ventana modal al montar el componente.
  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }

    // Cerramos el modal al desmontar el componente.
    return () => {
      if (dialog?.open) {
        dialog.close();
      }
    };
  }, []);

  // Gestionamos el cierre mediante la tecla Escape.
  const handleCancel = (event) => {
    event.preventDefault();
    onClose();
  };

  // ========================================
  // 2. RENDERIZADO DEL EJERCICIO
  // ========================================

  return (
    <dialog
      ref={dialogRef}
      className="exercise-detail"
      onCancel={handleCancel}
      aria-label={exercise.name}
    >
      {/* Nombre del ejercicio. */}
      <h3>{exercise.name}</h3>

      {/* Imagen del ejercicio. */}
      <div className="exercise-detail__media">
        {exercise.image_url ? (
          <img
            src={exercise.image_url}
            alt={exercise.name}
          />
        ) : (
          <p>Imagen pendiente de incorporar</p>
        )}
      </div>

      {/* Descripción general. */}
      <h4>Descripción</h4>
      <p>{exercise.description || "No disponible"}</p>

      {/* Categoría deportiva. */}
      <h4>Categoría</h4>
      <p>
        {getCategoryLabel(exercise.category) || "No especificada"}
      </p>

      {/* Patrón de movimiento. */}
      <h4>Tipo de movimiento</h4>
      <p>
        {getMovementLabel(exercise.movement_type) || "No especificado"}
      </p>

      {/* Músculo principal. */}
      <h4>Músculo principal</h4>
      <p>
        {getMuscleLabel(exercise.primary_muscle) || "No especificado"}
      </p>

      {/* Músculos secundarios. */}
      <h4>Músculos secundarios</h4>
      <p>
        {exercise.secondary_muscles
          ?.map((muscle) => getMuscleLabel(muscle))
          .join(", ") || "No especificados"}
      </p>

      {/* Equipamiento necesario. */}
      <h4>Equipamiento</h4>
      <p>
        {exercise.equipment
          ?.map((item) => getEquipmentLabel(item))
          .join(", ") || "No especificado"}
      </p>

      {/* Instrucciones de ejecución. */}
      <h4>Instrucciones</h4>
      <p>{exercise.instructions}</p>

      {/* Enlace al vídeo de ejecución. */}
      {exercise.video_url && (
        <a
          href={exercise.video_url}
          target="_blank"
          rel="noopener noreferrer"
        >
          Ver vídeo en YouTube
        </a>
      )}

      {/* Cierre de la ficha. */}
      <button type="button" onClick={onClose}>
        Cerrar
      </button>
    </dialog>
  );
};

export default ExerciseDetail;
