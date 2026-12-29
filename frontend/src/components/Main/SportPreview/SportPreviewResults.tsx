import { ChevronDown, Clock } from "lucide-react";
import type { PreviewExercise, PreviewJourney, SportPreviewResult } from "../../../services/sportPreview.service";

const loadBasis = {
  external_total: "carga total",
  per_implement: "por implemento",
  machine_reading: "lectura de la máquina",
};

function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return [minutes ? `${minutes} min` : "", remainder || !minutes ? `${remainder} s` : ""].filter(Boolean).join(" ");
}

function metricsFor(exercise: PreviewExercise) {
  if (exercise.method === "technical") {
    const [first] = exercise.workSecondsPerSet;
    const uniform = exercise.workSecondsPerSet.every((seconds) => seconds === first);
    const time = uniform ? formatDuration(first) : exercise.workSecondsPerSet.map(formatDuration).join(" / ");
    return { dose: `${exercise.sets} series · ${time} por serie`, intensity: "Técnica · sin RPE ni carga prescritos" };
  }
  const { min, max } = exercise.repetitions;
  const reps = min === max ? min : `${min}–${max}`;
  const load = exercise.load.unit === "bodyweight" ? "peso corporal" :
    `${exercise.load.value.toLocaleString("es-ES")} kg (${loadBasis[exercise.load.basis]})`;
  return { dose: `${exercise.sets} × ${reps} reps`, intensity: `RPE ${exercise.targetRpe.value.toLocaleString("es-ES")} · ${load}` };
}

function Journey({ journey, initiallyOpen }: { journey: PreviewJourney; initiallyOpen: boolean }) {
  return (
    <details className="sport-preview__journey" open={initiallyOpen}>
      <summary className="sport-preview__summary">
        <strong>{journey.id}</strong>
        <span className="sport-preview__duration">
          <Clock size={16} aria-hidden="true" />
          {formatDuration(journey.durationSeconds)} estimados
        </span>
        <ChevronDown className="sport-preview__chevron" size={18} aria-hidden="true" />
      </summary>
      <ol className="sport-preview__exercises">
        {journey.exercises.map((exercise, index) => {
          const { dose, intensity } = metricsFor(exercise);
          return (
            <li key={index}>
              <h4>{exercise.name}</h4>
              <dl className="sport-preview__metrics">
                <div><dt>Series</dt><dd>{dose}</dd></div>
                <div><dt>Intensidad</dt><dd>{intensity}</dd></div>
                <div><dt>Descanso</dt><dd>{formatDuration(exercise.restSeconds)}</dd></div>
              </dl>
            </li>
          );
        })}
      </ol>
    </details>
  );
}

const unavailable: Record<Exclude<SportPreviewResult["status"], "FEASIBLE">, string> = {
  SCENARIO_UNAVAILABLE: "Aún no hay un escenario disponible para esta selección.",
  PROVEN_INFEASIBLE: "El escenario disponible no permite completar el microciclo con esta selección.",
  INSUFFICIENT_CONTEXT: "Faltan datos del escenario para generar el microciclo.",
  SEARCH_INCONCLUSIVE: "La búsqueda alcanzó su límite sin encontrar un microciclo completo.",
};

const optimalityLabels: Record<Extract<SportPreviewResult, { status: "FEASIBLE" }>["optimality"], string> = {
  PROVEN_OPTIMAL: "Resultado óptimo dentro del escenario de demostración.",
  SEARCH_LIMITED: "Resultado factible. Se alcanzó el límite de búsqueda sin demostrar que sea óptimo.",
  CONTEXT_LIMITED: "Resultado factible. El contexto no permite demostrar que sea óptimo.",
  NOT_EVALUATED: "Resultado factible. No se evaluó la optimalidad.",
};

export default function SportPreviewResults({ result }: { result: SportPreviewResult }) {
  if (result.status !== "FEASIBLE") {
    return <p className="sport-preview__notice" role="status">{unavailable[result.status]}</p>;
  }
  return (
    <section className="sport-preview__results" aria-labelledby="sport-preview-journeys">
      <h3 id="sport-preview-journeys" className="home__configuration-title">Jornadas</h3>
      <p className="sport-preview__hint" role="status">
        {result.journeys.length} jornadas. {optimalityLabels[result.optimality]}
      </p>
      {result.journeys.map((journey, index) =>
        <Journey key={journey.id} journey={journey} initiallyOpen={index === 0} />
      )}
    </section>
  );
}
