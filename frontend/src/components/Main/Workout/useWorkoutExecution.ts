import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { isAxiosError } from "axios";
import { getWorkoutProgress, registerSet } from "../../../services/workout.service";
import {
  writeNote, editSet, removeSet, type SetMetrics,
  startWorkout, closeWorkout, readWorkoutSession, type WorkoutSession, type PlanProgress,
} from "../../../services/workout-session.service";
import type { SetInput } from "../../../types/sport.types";

function needsRead(error: unknown) {
  if (!isAxiosError(error)) return true;
  const status = error.response?.status;
  return !status || status >= 500 || status === 408 ||
    (status === 409 && error.response?.data?.code !== "SESSION_IDENTITY_CHANGED");
}

function message(error: unknown) {
  if (isAxiosError(error) && error.response?.data?.message) return error.response.data.message;
  return "No se pudo confirmar la operación.";
}

export function useWorkoutExecution(id: string) {
  const navigate = useNavigate();
  const [feedback, setFeedback] = useState<{id:string; message:string} | null>(null);
  const [session, setSession] = useState<WorkoutSession | null>(null);
  const current = useRef<WorkoutSession | null>(null);
  const mounted = useRef(false);
  const attempt = useRef<string | null>(null);
  const lock = useRef(false);
  const drafts = useRef(new Set<string>());
  const writes = useRef(0);
  const [pending, setPending] = useState(0);
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState("");
  const [unresolved, setUnresolved] = useState(false);
  const [editing, setEditing] = useState(false);
  const [dialog, setDialog] = useState(false);

  useLayoutEffect(() => {
    mounted.current = true;
    function leave(event: BeforeUnloadEvent) {
      if (!drafts.current.size) return;
      event.preventDefault();
      event.returnValue = true;
    }
    const confirmLeave = () => window.confirm("Hay comentarios sin guardar. ¿Salir y perder los borradores?");
    function traverse(event: NavigateEvent) {
      if (event.navigationType === "traverse" && event.cancelable && drafts.current.size && !confirmLeave())
        event.preventDefault();
    }
    function warn(event: MouseEvent) {
      if (!drafts.current.size || !(event.target instanceof Element) ||
          !event.target.closest("a[href], .header__logout") || event.ctrlKey || event.metaKey) return;
      if (!confirmLeave()) {
        event.preventDefault();
        event.stopPropagation();
      }
    }
    window.navigation?.addEventListener("navigate", traverse);
    window.addEventListener("beforeunload", leave);
    document.addEventListener("click", warn, true);
    return () => {
      mounted.current = false;
      window.navigation?.removeEventListener("navigate", traverse);
      window.removeEventListener("beforeunload", leave);
      document.removeEventListener("click", warn, true);
    };
  }, []);

  // Dos ejercicios distintos pueden guardarse en paralelo y responder en orden inverso.
  const accept = useCallback((next: WorkoutSession, workoutProgress?: PlanProgress) => {
    if (!mounted.current) return;
    const previous = current.current;
    if (String(next.workoutId).toLowerCase() !== id.toLowerCase() ||
        (previous && (previous.workoutSessionId !== next.workoutSessionId ||
          previous.sessionUuid !== next.sessionUuid))) {
      throw new Error("La ejecución no coincide con esta vista.");
    }
    if (previous && BigInt(next.version) < BigInt(previous.version)) return;
    if (previous && previous.status !== "active") return;
    current.current = next;
    if (next.status !== "active") {
      lock.current = true;
      if (drafts.current.size) {
        setSession(next);
        setNotice("La ejecución se ha cerrado. Copia tus borradores antes de salir.");
        return;
      }
      const confirmation = next.status === "discarded" ? "Entrenamiento descartado."
        : workoutProgress?.programComplete ? "Programa de 12 semanas completado."
        : next.advanced && workoutProgress?.currentCycle && workoutProgress.currentCycle > next.cycleNumber
          ? "Semana deportiva completada."
        : `Entrenamiento finalizado al ${next.progress} %.`;
      // El plan consume el avance confirmado una vez. No transportar series de otra ejecución.
      navigate("/plan", {
        replace: true,
        state: { workoutConfirmation: confirmation,
          workoutProgress: workoutProgress?.activeSession ? undefined : workoutProgress },
      });
      return;
    }
    setSession(next);
  }, [id, navigate]);

  // Ante una respuesta perdida solo consultamos. El reintento nunca repite el POST.
  async function reconcile(code?: string) {
    const previous = current.current;
    try {
      const next = previous
        ? await readWorkoutSession(previous.workoutSessionId)
        : (await getWorkoutProgress(id)).activeSession;
      if (!mounted.current) return;
      if (next) accept(next);
      setUnresolved(false);
      if (!next) {
        if (code === "SESSION_UUID_CONFLICT") attempt.current = null;
        setNotice(code === "ACTIVE_SESSION_EXISTS"
          ? "Ya hay otra ejecución abierta. Vuelve al plan para continuarla."
          : "No se encontró una ejecución abierta. Vuelve al plan para comprobar el día previsto.");
      } else {
        setNotice(code === "SESSION_VERSION_CONFLICT"
          ? "El progreso ha cambiado. Revísalo antes de volver a finalizar."
          : "Estado actualizado. Revisa el progreso antes de continuar.");
      }
    } catch {
      if (!mounted.current) return;
      setUnresolved(true);
      setNotice("No se pudo comprobar el resultado. Consulta el estado antes de continuar.");
    }
  }

  async function perform(action: "start" | "close" | "read") {
    if (lock.current || writes.current || (unresolved && action !== "read")) return;
    const active = current.current;
    if (action === "start" && active) return;
    if (action === "close" && (!active?.canWrite || active.version !== session?.version)) return;
    lock.current = true;
    setDialog(false);
    setNotice("");
    setBusy(action === "read" ? "Comprobando estado..." : action === "start"
      ? "Iniciando entrenamiento..." : active?.registeredSetCount || active?.notes?.length ? "Finalizando..." : "Descartando...");
    try {
      if (action === "read") return await reconcile();
      if (active) {
        const result = await closeWorkout(active);
        accept(result.session, result.planProgress);
      } else {
        attempt.current ??= crypto.randomUUID();
        accept(await startWorkout(id, attempt.current));
      }
    } catch (error) {
      if (!mounted.current) return;
      const code = isAxiosError(error) ? error.response?.data?.code : undefined;
      if (code === "DAY_MISMATCH" || code === "INVALID_PLAN" || (!active && code === "PLAN_NOT_ACTIVE")) {
        setNotice(message(error) + " Vuelve al plan para consultar el día disponible.");
      } else if (needsRead(error)) {
        setBusy("Comprobando estado...");
        await reconcile(code);
      } else setNotice(message(error));
    } finally {
      if (mounted.current && (!current.current || current.current.status === "active")) {
        lock.current = false;
        setBusy("");
      }
    }
  }

  async function save(exerciseId: string, data: SetInput) {
    const active = current.current;
    if (!active?.canWrite || active.sessionUuid !== data.session_uuid ||
        lock.current || dialog || unresolved) throw new Error("Consulta el estado de la sesión.");
    writes.current++;
    setPending(writes.current);
    setNotice("");
    try {
      const result: { session: WorkoutSession } = await registerSet(exerciseId, data);
      accept(result.session);
      if (mounted.current && current.current === result.session) {
        const saved = result.session.registeredSets.find(r =>
          r.workout_exercise_id === exerciseId && r.set_number === data.set_number);
        if (saved) setFeedback({ id:saved.id, message:
          result.session.completedExercises.includes(exerciseId) && !active.completedExercises.includes(exerciseId)
            ? "Ejercicio completado."
            : data.set_number === 1 ? "Primera serie completada."
            : data.set_number === 2 ? "¡Segunda serie, sigue así!" : "Serie guardada." });
      }
    } catch (error) {
      if (!mounted.current) return;
      if (needsRead(error)) {
        await reconcile();
        // Una posición ocupada por otra pestaña no confirma nuestro envío.
        if (isAxiosError(error) && error.response?.status === 409) throw error;
        if (current.current?.registeredSets.some(record =>
          record.workout_exercise_id === exerciseId && record.set_number === data.set_number)) return;
        if (!isAxiosError(error) || !error.response) throw new Error("Comprueba las series registradas.", { cause: error });
      }
      throw error;
    } finally {
      writes.current--;
      if (mounted.current) setPending(writes.current);
    }
  }

  // El diálogo reserva la ejecución completa hasta cancelar o confirmar.
  function beginCorrection() {
    if (lock.current || writes.current || unresolved || dialog || !current.current?.canWrite) return false;
    lock.current = true;
    setEditing(true);
    setNotice("");
    return true;
  }

  function endCorrection() {
    if (!mounted.current) return;
    lock.current = false;
    setEditing(false);
  }

  async function correct(recordId: string, metrics: SetMetrics | null) {
    const active = current.current;
    if (!active?.canWrite || !editing || !lock.current || !session) return;
    let conflict = false;
    let removed = false;
    if (!unresolved) {
      try {
        if (metrics) {
          accept(await editSet(recordId, session.version, metrics));
          return;
        }
        await removeSet(recordId, session.version);
        removed = true;
      } catch (error) {
        const status = isAxiosError(error) ? error.response?.status : undefined;
        if (!needsRead(error) && status !== 404) throw new Error(message(error), { cause: error });
        conflict = status === 409 || status === 404;
      }
    }

    // DELETE devuelve 204. Una respuesta incierta también exige releer antes de escribir.
    if (!mounted.current) return;
    let latest: WorkoutSession;
    try {
      latest = await readWorkoutSession(active.workoutSessionId);
      if (!mounted.current) return;
      accept(latest);
      setUnresolved(false);
    } catch (error) {
      setUnresolved(true);
      const warning = removed
        ? "Serie eliminada. Vuelve a consultar el progreso."
        : "No se pudo comprobar el resultado. Vuelve a consultar el estado.";
      setNotice(warning);
      throw new Error(warning, { cause: error });
    }
    const saved = latest.registeredSets.find(row => row.id === recordId);
    if (!saved || !latest.canWrite) {
      setNotice(!saved ? "La serie ya no está registrada." : "La ejecución ya no permite cambios.");
      return;
    }
    if (!conflict && metrics && Object.entries(metrics).every(([key, value]) =>
      Number(saved[key as keyof SetMetrics]) === value)) {
      setNotice("Cambios comprobados.");
      return;
    }
    setNotice("");
    throw new Error("El estado ha cambiado. Revisa los valores actuales antes de confirmar de nuevo.");
  }

  async function saveNote(exerciseId: string, comment: string | null) {
    const active = current.current;
    if (!active || active.version !== session?.version || !beginCorrection())
      throw new Error("Espera a que termine la operación en curso.");
    try {
      try {
        const updated = await writeNote(active, exerciseId, comment);
        if (updated) {
          accept(updated);
          return;
        }
      } catch (error) {
        if (!needsRead(error) && !(isAxiosError(error) && error.response?.status === 404))
          throw new Error(message(error), { cause: error });
      }
      await reconcile();
      const latest = current.current;
      const actual = latest?.notes?.find(n => n.workoutExerciseId === exerciseId)?.comment ?? null;
      if (latest === active || actual !== comment)
        throw new Error("Revisa el comentario guardado antes de volver a intentarlo.");
    } finally {
      endCorrection();
    }
  }

  function requestFinish() {
    if (drafts.current.size) {
      setNotice("Guarda o cancela los comentarios pendientes antes de finalizar.");
      return;
    }
    if (!session?.canWrite || lock.current || writes.current || unresolved) return;
    if (session.isCompleted) void perform("close");
    else setDialog(true);
  }

  const correction = {
    begin: beginCorrection, end: endCorrection, submit: correct, unresolved,
    allowed: session?.canWrite, disabled: Boolean(pending || busy || unresolved),
  };
  function markDraft(id: string, dirty: boolean) {
    if (dirty) drafts.current.add(id);
    else drafts.current.delete(id);
    if (!drafts.current.size) setNotice(old => old.startsWith("Guarda o cancela") ? "" : old);
  }

  return { feedback, markDraft, saveNote, session, accept, save, busy, pending, notice, unresolved, dialog, requestFinish, editing, correction,
    cancel: () => setDialog(false), confirm: () => perform("close"),
    start: () => perform("start"), retry: () => perform("read") };
}
