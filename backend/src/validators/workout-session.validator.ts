import { body, param } from "express-validator";

export const noteExerciseId = param("workoutExerciseId").isUUID();
export const sessionId = param("workoutSessionId").isUUID();
export const fields = (...names: string[]) => body().custom(value =>
  value && typeof value === "object" && !Array.isArray(value)
    && Object.keys(value).every(key => names.includes(key) && !Array.isArray(value[key]))
).withMessage("Cuerpo o campos no permitidos.");

export const startBody = [fields("session_uuid"), body("session_uuid").isString().isUUID()];

export function closeBody(discard: boolean) {
  const flag = discard ? "confirmDiscard" : "confirmPartial";
  return [
    fields("expectedVersion", flag),
    body("expectedVersion").isString().matches(/^[1-9][0-9]{0,18}$/).bail()
      .custom(v => BigInt(v) <= 9223372036854775807n),
    body(flag).custom(value => discard ? value === true : typeof value === "boolean"),
  ];
}
