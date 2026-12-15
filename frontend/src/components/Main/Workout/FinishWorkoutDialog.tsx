import { useLayoutEffect, useRef } from "react";
import "./FinishWorkoutDialog.css";

interface Props {
  progress: number;
  registered: number;
  hasNotes: boolean;
  pending: string[];
  onCancel: () => void;
  onConfirm: () => void;
}

export default function FinishWorkoutDialog({ progress, registered, hasNotes, pending, onCancel, onConfirm }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const empty = registered === 0 && !hasNotes;
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    dialog.querySelector("button")?.focus();
    return () => dialog.close();
  }, []);

  return (
    <dialog ref={ref} className="finish-dialog" aria-labelledby="finish-title"
      aria-describedby="finish-summary finish-effect" onCancel={onCancel}>
      <h3 id="finish-title">{empty ? "¿Descartar entrenamiento?" : "¿Finalizar entrenamiento?"}</h3>
      <p id="finish-summary">{progress} % completado · Series registradas: {registered}</p>
      <p id="finish-effect">{empty
        ? "Todavía no has guardado ninguna serie. El descarte mantiene el día pendiente."
        : !registered ? "Se conservarán tus comentarios sin avanzar al siguiente día."
        : "Se conservarán tus series y tu progreso real. Avanzarás al siguiente día del plan."}</p>
      <h4>Ejercicios pendientes ({pending.length})</h4>
      <ul>{pending.map((name, index) => <li key={index}>{name}</li>)}</ul>
      <div className="finish-dialog__actions">
        <button type="button" onClick={onCancel}>Continuar entrenando</button>
        <button type="button" onClick={onConfirm}>
          {empty ? "Descartar entrenamiento" : "Finalizar igualmente"}
        </button>
      </div>
    </dialog>
  );
}
