import type { Request, Response } from "express";
import { sendSportError } from "./sport-error-response.ts";
import * as planService from "../services/plan.service.js";
import type {
  CreatePlanInput,
  UpdatePlanStatusInput,
} from "../types/sport.types.ts";

type PlanRequest = Request<{ id: string }>;
type CreateRequest = Request<Record<string, never>, unknown, CreatePlanInput>;
type StatusRequest = Request<{ id: string }, unknown, UpdatePlanStatusInput>;

function ownerId(request: Request): string {
  if (!request.user) throw new Error("El propietario es obligatorio.");
  return request.user.id;
}

export async function createPlan(req: CreateRequest, res: Response) {
  try {
    const plan = await planService.createPlan(req.body, ownerId(req));
    return res.status(201).json({
      message: "Plan de entrenamiento creado correctamente.",
      plan,
    });
  } catch (error) {
    return sendSportError(res, error, "createPlan");
  }
}

export async function getPlans(req: Request, res: Response) {
  try {
    return res.status(200).json(await planService.getPlans(ownerId(req)));
  } catch (error) {
    return sendSportError(res, error, "getPlans");
  }
}

export async function getActivePlan(req: Request, res: Response) {
  try {
    return res.status(200).json(await planService.getActivePlan(ownerId(req)));
  } catch (error) {
    return sendSportError(res, error, "getActivePlan");
  }
}

export async function getPlanById(req: PlanRequest, res: Response) {
  try {
    return res.status(200).json(await planService.getPlanById(req.params.id, ownerId(req)));
  } catch (error) {
    return sendSportError(res, error, "getPlanById");
  }
}

export async function updatePlanStatus(req: StatusRequest, res: Response) {
  try {
    const plan = await planService.updatePlanStatus(req.params.id, req.body.status, ownerId(req));
    return res.status(200).json({
      message: "Estado del plan actualizado correctamente.",
      plan,
    });
  } catch (error) {
    return sendSportError(res, error, "updatePlanStatus");
  }
}

export async function getPlanProgress(req: PlanRequest, res: Response) {
  try {
    return res.status(200).json(await planService.getPlanProgress(req.params.id, ownerId(req)));
  } catch (error) {
    return sendSportError(res, error, "getPlanProgress");
  }
}

export async function deletePlan(req: PlanRequest, res: Response) {
  try {
    await planService.deletePlan(req.params.id, ownerId(req));
    return res.status(204).send();
  } catch (error) {
    return sendSportError(res, error, "deletePlan");
  }
}
