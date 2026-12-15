import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import LoadingIndicator from "../../../../LoadingIndicator";

interface Props {
  title: string;
  deleting: boolean;
  checking: boolean;
  children: ReactNode;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

export default function SetCorrectionDialog({
  title, deleting, checking, children, onClose, onConfirm,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const sending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    dialog.querySelector<HTMLElement>(deleting ? "button" : "input")?.focus();
    return () => dialog.close();
  }, [deleting]);

  // El formulario de corrección debe estar fuera del formulario de registro.
  return (
    <dialog ref={ref} className="set-dialog" aria-labelledby="set-dialog-title"
      onCancel={event => {
        event.preventDefault();
        if (!sending.current) onClose();
      }}>
      <form className="set-form" aria-busy={busy} noValidate={checking} onSubmit={async event => {
        event.preventDefault();
        event.stopPropagation();
        if (sending.current) return;
        sending.current = true;
        setBusy(true);
        setError("");
        try {
          await onConfirm();
          onClose();
        } catch (reason) {
          if (ref.current) setError(reason instanceof Error ? reason.message : "No se pudo guardar.");
        } finally {
          sending.current = false;
          if (ref.current) setBusy(false);
        }
      }}>
        <h3 id="set-dialog-title">{title}</h3>
        <fieldset disabled={busy || checking}>{children}</fieldset>
        {error && <p role="alert" className="set-form__error">{error}</p>}
        <button type="button" className="set-form__cancel-extra" disabled={busy} onClick={onClose}>
          Cancelar
        </button>
        <button type="submit" className="set-form__submit" disabled={busy}>
          {busy ? <LoadingIndicator inline size="sm" message={checking ? "Consultando estado..."
            : deleting ? "Eliminando serie..." : "Guardando cambios..."} />
            : checking ? "Consultar estado" : deleting ? "Confirmar eliminación" : "Guardar cambios"}
        </button>
      </form>
    </dialog>
  );
}
