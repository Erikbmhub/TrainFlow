import type { WorkoutReference } from "../../../../services/workout-session.service";

function FinishedAt({ date }: { date: string }) {
  return <time dateTime={date}>{new Date(date).toLocaleString("es-ES")}</time>;
}

export default function PreviousWorkout({ reference }: { reference?: WorkoutReference }) {
  return (
    <details className="exercise-card__history">
      <summary className="exercise-card__history-title">Último entrenamiento</summary>
      {!reference && <p className="exercise-card__history-message">Todavía no tienes registros anteriores.</p>}
      {reference?.setsFinishedAt && (
        <p>Series anteriores · <FinishedAt date={reference.setsFinishedAt} /></p>
      )}
      {reference?.sets.map((item, index) => (
        <div key={index} className="exercise-card__history-set">
          <span className="exercise-card__history-number">Serie {item.set_number}</span>
          <span>{item.additional ? "Adicional" : "Planificada"}</span>
          {item.weight_kg != null && <span>{item.weight_kg} kg</span>}
          {item.reps != null && <span>{item.reps} reps.</span>}
          {item.duration_seconds != null && <span>{item.duration_seconds} s</span>}
          {item.distance_meters != null && <span>{item.distance_meters} m</span>}
          {item.rpe != null && <span>RPE {item.rpe}</span>}
        </div>
      ))}
      {reference?.comment && reference.commentFinishedAt && <>
        <p>Comentario anterior · <FinishedAt date={reference.commentFinishedAt} /></p>
        <p className="exercise-card__previous-comment">{reference.comment}</p>
      </>}
    </details>
  );
}
