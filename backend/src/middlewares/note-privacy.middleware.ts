import type { ErrorRequestHandler, Request } from "express";

export const noteRoute = "/api/workout-sessions/:workoutSessionId/exercises/:workoutExerciseId/note";

// La URL original incluye la consulta incluso si Express ha recortado la ruta.
const noteUrl = /^\/api\/workout-sessions\/[^/]+\/exercises\/[^/]+\/note\/?(?:\?|$)/i;

export function skipNoteLog(req: Pick<Request, "originalUrl">): boolean {
  return noteUrl.test(req.originalUrl);
}

// Los errores del parser pueden contener fragmentos del comentario.
export const handleNoteBodyError: ErrorRequestHandler = (error, _req, res, next) => {
  if (!error.type) return next(error);
  res.status(error.status === 413 ? 413 : 400).json({
    code: "INVALID_NOTE",
    message: "Cuerpo no válido.",
  });
};
