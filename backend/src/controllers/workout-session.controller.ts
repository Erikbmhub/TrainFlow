import type { RequestHandler } from "express";
import { sendSportError } from "./sport-error-response.ts";
import { workoutReferences, changeNote, startSession, readSession, closeSession } from "../services/workout-session.service.js";
import type { CloseSessionInput, NoteInput, StartSessionInput } from "../types/sport.types.ts";

type SessionParams = {
  id: string;
  workoutSessionId: string;
  workoutExerciseId: string;
};
type SessionQuery = { expectedVersion?: string };
type SessionBody = StartSessionInput & CloseSessionInput & NoteInput;
type SessionHandler = RequestHandler<SessionParams, unknown, SessionBody, SessionQuery>;

export function sessionAction(action: "references" | "start" | "read" | "finished" | "discarded" | "saveNote" | "deleteNote"): SessionHandler {
  return async (req, res) => {
    try {
      if (!req.user) {
        res.status(401).json({ message: "Autenticación requerida." });
        return;
      }
      const owner = req.user.id;
      if (action === "references") {
        res.set("Cache-Control", "private, no-store").json(await workoutReferences(req.params.id, owner));
      } else if (action === "saveNote" || action === "deleteNote") {
        const save = action === "saveNote";
        const text = req.body?.comment;
        const comment = typeof text === "string" ? text.replace(/\r\n?/g, "\n") : "";
        if (save ? Object.keys(req.body ?? {}).length !== 1 || !comment.trim() ||
            comment.includes("\0") || /[\uD800-\uDFFF]/u.test(comment) || Array.from(comment).length > 1000
          : Object.keys(req.body ?? {}).length > 0) {
          res.status(400).json({ code: "INVALID_NOTE", message: "Comentario no válido." });
          return;
        }
        const result = await changeNote(req.params.workoutSessionId, owner, req.params.workoutExerciseId,
          req.query.expectedVersion, save ? comment : null);
        if (save) res.status(result.created ? 201 : 200).json(result.session);
        else res.status(204).end();
      } else if (action === "start") {
        const result = await startSession(req.params.id, owner, req.body.session_uuid);
        res.status(result.created ? 201 : 200).json(result.session);
      } else {
        const id = req.params.workoutSessionId;
        res.json(action === "read" ? await readSession(id, owner)
          : await closeSession(id, owner, action, req.body));
      }
    } catch (error) {
      sendSportError(res, error, "sessionAction");
    }
  };
}
