import { useId, useRef, useState } from "react";
import LoadingIndicator from "../../LoadingIndicator";
import "./ExerciseNotes.css";

interface Props {
  saved?: string;
  writable: boolean;
  disabled: boolean;
  onDirty: (dirty: boolean) => void;
  onSave: (value: string | null) => Promise<void>;
}

export default function ExerciseNotes({ saved, writable, disabled, onDirty, onSave }: Props) {
  const id = useId();
  const lock = useRef(false);
  const [draft, setDraft] = useState<{ base?: string; text: string } | null>(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const text = draft?.text ?? "";
  const count = Array.from(text).length;
  const changed = draft && draft.base !== saved;
  const dirty = Boolean(draft && text !== (draft.base ?? ""));
  const editing = Boolean(draft || (!saved && writable));

  function reset() {
    setDraft(null);
    onDirty(false);
    setError("");
    setNotice("");
  }

  async function submit(value: string | null) {
    if (lock.current || disabled || !writable) return;
    if (value === null && !window.confirm("¿Eliminar este comentario?")) return;
    if (value !== null && (saved || changed) && !window.confirm("¿Guardar los cambios y sustituir el comentario actual?")) return;
    lock.current = true;
    setBusy(value === null ? "Eliminando comentario..." : "Guardando comentario...");
    setError("");
    setNotice("");
    try {
      await onSave(value);
      reset();
      setNotice(value === null ? "Comentario eliminado." : "Comentario guardado.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo confirmar el cambio.");
    } finally {
      lock.current = false;
      setBusy("");
    }
  }

  if (!writable && !saved && !draft) return null;
  return (
    <section className="exercise-notes" aria-labelledby={id} aria-busy={Boolean(busy)}>
      <h4 id={id}>Mis comentarios</h4>
      {changed && <p role="alert">Otra operación ha cambiado el comentario. Revisa la versión actual.</p>}
      {saved && (!editing || changed) && <p className="exercise-notes__text">{saved}</p>}
      {editing && <>
        <textarea rows={3} aria-labelledby={id} aria-describedby={id + "-count"}
          readOnly={!writable || Boolean(busy)} value={text} aria-invalid={count > 1000}
          onChange={event => {
            const value = event.target.value;
            const base = draft ? draft.base : saved;
            setDraft({ text: value, base });
            onDirty(value !== (base ?? ""));
            setNotice("");
            setError("");
          }} />
        <small id={id + "-count"}>{count}/1000{dirty && " · Sin guardar"}</small>
      </>}
      <div>
        {editing ? <>
          {writable && <button type="button" disabled={disabled || !text.trim() || count > 1000 || text === saved}
            onClick={() => submit(text)}>Guardar comentario</button>}
          {draft && <button type="button" disabled={Boolean(busy)} onClick={() => {
            if (!dirty || window.confirm("¿Descartar los cambios sin guardar?")) reset();
          }}>Cancelar comentario</button>}
        </> : writable && <>
          <button type="button" disabled={disabled} onClick={() => {
            reset();
            setDraft({ base: saved, text: saved ?? "" });
          }}>Editar comentario</button>
          <button type="button" disabled={disabled} onClick={() => submit(null)}>Eliminar comentario</button>
        </>}
      </div>
      {busy && <LoadingIndicator inline size="sm" message={busy} />}
      {error && <p role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
    </section>
  );
}
