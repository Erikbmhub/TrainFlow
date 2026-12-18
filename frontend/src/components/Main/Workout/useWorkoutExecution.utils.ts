import { isAxiosError } from "axios";

export function needsWorkoutRead(error: unknown) {
  if (!isAxiosError(error)) return true;
  const status = error.response?.status;
  return !status || status >= 500 || status === 408 ||
    (status === 409 && error.response?.data?.code !== "SESSION_IDENTITY_CHANGED");
}

export function workoutErrorMessage(error: unknown) {
  if (isAxiosError(error) && error.response?.data?.message) return error.response.data.message;
  return "No se pudo confirmar la operación.";
}
