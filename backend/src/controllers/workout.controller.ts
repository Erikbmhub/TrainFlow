import type { Request, Response } from "express";
import { sendSportError } from "./sport-error-response.ts";
import * as workoutService from "../services/workout.service.js";
import type { HistoryPatchInput, SetInput } from "../types/sport.types.ts";

type ResourceRequest = Request<{ id: string }>;
type SetRequest = Request<{ id: string }, unknown, SetInput>;
type HistoryRequest = Request<{ id: string }, unknown, HistoryPatchInput, { expectedVersion?: string }>;

function ownerId(request: Request): string {
  if (!request.user) throw new Error("El propietario es obligatorio.");
  return request.user.id;
}

export async function getWorkoutById(req: ResourceRequest, res: Response) {
  try {
    return res.status(200).json(await workoutService.getWorkoutById(req.params.id, ownerId(req)));
  } catch (error) {
    return sendSportError(res, error, "getWorkoutById");
  }
}

export async function getWorkoutExerciseById(req: ResourceRequest, res: Response) {
  try {
    return res.status(200).json(await workoutService.getWorkoutExerciseById(req.params.id, ownerId(req)));
  } catch (error) {
    return sendSportError(res, error, "getWorkoutExerciseById");
  }
}

export async function registerSet(req: SetRequest, res: Response) {
  try {
    const result = await workoutService.registerSet(req.params.id, req.body, ownerId(req));
    return res.status(201).json({
      message: "Serie registrada correctamente.",
      ...result,
    });
  } catch (error) {
    return sendSportError(res, error, "registerSet");
  }
}

export async function getExerciseHistory(req: ResourceRequest, res: Response) {
  try {
    return res.status(200).json(await workoutService.getExerciseHistory(req.params.id, ownerId(req)));
  } catch (error) {
    return sendSportError(res, error, "getExerciseHistory");
  }
}

export async function getGlobalExerciseHistory(req: ResourceRequest, res: Response) {
  try {
    return res.status(200).json(await workoutService.getGlobalExerciseHistory(req.params.id, ownerId(req)));
  } catch (error) {
    return sendSportError(res, error, "getGlobalExerciseHistory");
  }
}

export async function getWorkoutProgress(req: ResourceRequest, res: Response) {
  try {
    return res.status(200).json(await workoutService.getWorkoutProgress(req.params.id, ownerId(req)));
  } catch (error) {
    return sendSportError(res, error, "getWorkoutProgress");
  }
}

export async function updateExerciseHistory(req: HistoryRequest, res: Response) {
  try {
    const result = await workoutService.updateExerciseHistory(
      req.params.id,
      ownerId(req),
      req.query.expectedVersion,
      req.body,
    );
    return res.status(200).json({ message: "Serie actualizada.", ...result });
  } catch (error) {
    return sendSportError(res, error, "changeHistory");
  }
}

export async function deleteExerciseHistory(req: HistoryRequest, res: Response) {
  try {
    await workoutService.deleteExerciseHistory(req.params.id, ownerId(req), req.query.expectedVersion);
    return res.status(204).send();
  } catch (error) {
    return sendSportError(res, error, "changeHistory");
  }
}
