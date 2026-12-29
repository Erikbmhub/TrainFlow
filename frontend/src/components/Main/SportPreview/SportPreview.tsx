import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import LoadingIndicator from "../../LoadingIndicator";
import { fetchSportPreview, sportPreviewError } from "../../../services/sportPreview.service";
import type { SportPreviewResult, SportPreviewSelection } from "../../../services/sportPreview.service";
import SportPreviewResults from "./SportPreviewResults";
import "../Home/Home.css";
import "./SportPreview.css";

const initialSelection: SportPreviewSelection = {
  objective: "cuerpo_griego", level: "intermediate", profile: { kind: "neutral" }, minutes: 60, sessions: 4,
};

const objectives = [["strength", "Fuerza"], ["hypertrophy", "Hipertrofia"], ["cuerpo_griego", "Cuerpo griego"]];
const levels = [["beginner", "Principiante"], ["intermediate", "Intermedio"], ["expert", "Experto"]];
const profiles = [["neutral", "Neutro"], ["male", "Masculino"], ["female", "Femenino"], ["custom", "Personalizado"]];
const regions = {
  chest: "Pecho", lats: "Dorsales", "upper-back": "Espalda alta",
  "anterior-deltoid": "Deltoides anterior", "lateral-deltoid": "Deltoides lateral", "posterior-deltoid": "Deltoides posterior",
  biceps: "Bíceps", triceps: "Tríceps", quadriceps: "Cuádriceps", hamstrings: "Isquiosurales",
  glutes: "Glúteos", calves: "Gemelos", trunk: "Tronco", "hip-abductors": "Abductores de cadera",
};

type PreviewState = { kind: "idle" | "loading" } |
  { kind: "error"; message: string } |
  { kind: "result"; result: SportPreviewResult };

export default function SportPreview() {
  const [selection, setSelection] = useState(initialSelection);
  const [state, setState] = useState<PreviewState>({ kind: "idle" });
  const activeRequest = useRef<AbortController | null>(null);
  const loading = state.kind === "loading";
  const emphasis = selection.profile.emphasis ?? [];

  useEffect(() => () => {
    activeRequest.current?.abort();
    activeRequest.current = null;
  }, []);

  function edit<K extends keyof SportPreviewSelection>(field: K, value: SportPreviewSelection[K]) {
    if (activeRequest.current) return;
    setSelection((previous) => ({ ...previous, [field]: value }));
    setState({ kind: "idle" });
  }

  async function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (activeRequest.current) return;
    const controller = new AbortController();
    activeRequest.current = controller;
    setState({ kind: "loading" });
    try {
      const result = await fetchSportPreview(selection, controller.signal);
      if (activeRequest.current === controller) setState({ kind: "result", result });
    } catch (error) {
      if (activeRequest.current === controller) setState({ kind: "error", message: sportPreviewError(error) });
    } finally {
      if (activeRequest.current === controller) activeRequest.current = null;
    }
  }

  function updateEmphasis(next: string[]) {
    edit("profile", { kind: "custom", emphasis: next });
  }

  return (
    <section className="home sport-preview" aria-labelledby="sport-preview-title">
      <header className="home__intro">
        <Link className="sport-preview__back" to="/"><ArrowLeft size={18} aria-hidden="true" /> Volver a Inicio</Link>
        <h2 id="sport-preview-title" className="home__title">Previsualizar microciclo V2</h2>
        <p className="sport-preview__boundary">Demostración V2 · no es un plan operativo</p>
        <p className="home__description">Fase habitual. Las cargas son simuladas y no se guardan.</p>
      </header>

      <form className="home__configuration" onSubmit={generate} aria-busy={loading}>
        <fieldset className="sport-preview__fields" disabled={loading}>
          <legend className="home__configuration-title">Configura la previsualización</legend>
          <label>Objetivo
            <select value={selection.objective} onChange={(event) => edit("objective", event.target.value as SportPreviewSelection["objective"])}>
              {objectives.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </select>
          </label>
          <label>Nivel
            <select value={selection.level} onChange={(event) => edit("level", event.target.value as SportPreviewSelection["level"])}>
              {levels.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </select>
          </label>
          <label>Perfil
            <select value={selection.profile.kind} onChange={(event) => {
              const kind = event.target.value as SportPreviewSelection["profile"]["kind"];
              edit("profile", kind === "custom" ? { kind, emphasis: [] } : { kind });
            }}>
              {profiles.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </select>
          </label>
          <label>Duración
            <select value={selection.minutes} onChange={(event) => edit("minutes", Number(event.target.value) as SportPreviewSelection["minutes"])}>
              <option value="60">Hasta 60 min</option>
              <option value="90">Hasta 90 min</option>
            </select>
          </label>
          <label>Jornadas
            <select value={selection.sessions} onChange={(event) => edit("sessions", Number(event.target.value) as SportPreviewSelection["sessions"])}>
              {[3, 4, 5, 6].map((count) => <option key={count} value={count}>{count} jornadas</option>)}
            </select>
          </label>

          {selection.profile.kind === "custom" && (
            <div className="sport-preview__emphasis">
              <label>Añadir región de énfasis
                <select value="" onChange={(event) => {
                  if (event.target.value) updateEmphasis([...emphasis, event.target.value]);
                }}>
                  <option value="">Selecciona una región</option>
                  {Object.entries(regions).filter(([id]) => !emphasis.includes(id)).map(([id, name]) =>
                    <option key={id} value={id}>{name}</option>
                  )}
                </select>
              </label>
              {emphasis.length > 0 && (
                <ol aria-label="Orden de énfasis">
                  {emphasis.map((id) => {
                    const name = regions[id as keyof typeof regions];
                    return (
                      <li key={id}>{name}
                        <button type="button" aria-label={`Quitar ${name}`} onClick={() => updateEmphasis(emphasis.filter((region) => region !== id))}>
                          Quitar
                        </button>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>
          )}
        </fieldset>
        <button type="submit" className="home__plan-link sport-preview__submit" aria-disabled={loading}>
          Generar previsualización
        </button>
      </form>

      {loading && <LoadingIndicator message="Generando previsualización..." />}
      {state.kind === "error" && <p className="home__error" role="alert">{state.message}</p>}
      {state.kind === "result" && <SportPreviewResults result={state.result} />}
    </section>
  );
}
