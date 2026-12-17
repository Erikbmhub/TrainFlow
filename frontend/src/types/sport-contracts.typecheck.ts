import type { AuthenticatedUser } from "./auth.types";
import type { CloseSessionInput, ExerciseHistory, SetInput, WorkoutSession } from "./sport.types";

const validUser: AuthenticatedUser = { id: "550e8400-e29b-41d4-a716-446655440000", username: "Erik", role: "user", subscription_type: "free" };
const validSet: SetInput = { session_uuid: validUser.id, set_number: 1, reps: null, rpe: 7 };
const validHistory: ExerciseHistory = { id: validUser.id, workout_exercise_id: validUser.id, session_uuid: validUser.id, set_number: 1, rpe: "7.5" };
const validSession: Pick<WorkoutSession, "status" | "version" | "registeredSets"> = { status: "active", version: "1", registeredSets: [validHistory] };
const validClose: CloseSessionInput = { expectedVersion: "1", confirmDiscard: true };

void validSet; void validSession; void validClose;
// @ts-expect-error Los identificadores de contrato no son números.
const invalidUser: AuthenticatedUser = { ...validUser, id: 7 };
// @ts-expect-error La versión pública se transporta como cadena.
const invalidClose: CloseSessionInput = { expectedVersion: 1 };
// @ts-expect-error El estado deportivo está cerrado a sus valores públicos.
const invalidSession: Pick<WorkoutSession, "status"> = { status: "pending" };
void invalidUser; void invalidClose; void invalidSession;
