import type { AuthenticatedIdentity } from "./auth.types.ts";
import type { CloseSessionInput, ExerciseHistory, SetInput, SessionProgress } from "./sport.types.ts";

const validIdentity: AuthenticatedIdentity = { id: "550e8400-e29b-41d4-a716-446655440000", username: "Erik", role: "user", subscription_type: "free" };
const validSet: SetInput = { session_uuid: validIdentity.id, set_number: 1, weight_kg: null, reps: 8, rpe: 7 };
const validHistory: ExerciseHistory = { id: validIdentity.id, workout_exercise_id: validIdentity.id, session_uuid: validIdentity.id, set_number: 1, rpe: "7.5" };
const validSession: Pick<SessionProgress, "status" | "version" | "registeredSets"> = { status: "active", version: "1", registeredSets: [validHistory] };
const validClose: CloseSessionInput = { expectedVersion: "1", confirmPartial: false };

void validSet; void validSession; void validClose;
// @ts-expect-error Los identificadores de contrato no son números.
const invalidIdentity: AuthenticatedIdentity = { ...validIdentity, id: 7 };
// @ts-expect-error La versión pública se transporta como cadena.
const invalidClose: CloseSessionInput = { expectedVersion: 1 };
// @ts-expect-error El estado deportivo está cerrado a sus valores públicos.
const invalidSession: Pick<SessionProgress, "status"> = { status: "pending" };
void invalidIdentity; void invalidClose; void invalidSession;
