import { useState } from "react";
import { getWorkoutProgress } from "../../../services/workout.service";
import type { WorkoutSession } from "../../../services/workout-session.service";
import LoadingIndicator from "../../LoadingIndicator";

type Execution = WorkoutSession & { startedAt: string; cycleNumber: number };

export default function HistoryNotes({ day }: { day: { id: string; dayNumber: number } }) {
  const [rows, setRows] = useState<Execution[]>();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState(false);
  async function show() {
    if (rows) return setOpen(!open);
    setOpen(true);
    setError(false);
    try {
      const { sessions } = await getWorkoutProgress(day.id);
      setRows(sessions.filter((row: Execution) => row.notes?.length));
    } catch {
      setError(true);
    }
  }
  return <div>
    <button type="button" className="history__button" aria-expanded={open}
      disabled={open && !rows && !error} onClick={show}>
      {error ? "Reintentar comentarios" : "Comentarios"} del día {day.dayNumber}
    </button>
    {open && (error ? <p role="alert">No se pudieron consultar los comentarios.</p>
      : !rows ? <LoadingIndicator message="Consultando comentarios..." />
      : !rows.length ? <p>Sin comentarios.</p>
      : rows.map(row => <section key={row.workoutSessionId}>
        <h4>Ciclo {row.cycleNumber} · {new Date(row.startedAt).toLocaleString("es-ES")}</h4>
        {row.notes.map(note => <div key={note.workoutExerciseId}>
          <strong>{note.exerciseName}</strong>
          <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{note.comment}</p>
        </div>)}
      </section>))}
  </div>;
}
