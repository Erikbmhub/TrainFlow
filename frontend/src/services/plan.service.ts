import api from "./api";
import type {
  CreatePlanInput,
  PlanDetail,
  PlanProgress,
  PlanResponse,
  PlanStatus,
  TrainingPlan,
} from "../types/sport.types";
import {
  contract,
  isPlanDetail,
  isPlanProgress,
  isPlanResponse,
  isTrainingPlan,
  isTrainingPlanList,
} from "../types/sport.contracts";

const errorMessage = (error: unknown) => error instanceof Error ? error.message : "Error desconocido";

export const createPlan = async (parameters: CreatePlanInput): Promise<PlanResponse> => {
  try {
    const response = await api.post<unknown>("/plans", parameters);
    if (isPlanResponse(response.data)) return response.data;
    return { message: "", plan: contract(response.data, isTrainingPlan, "TrainingPlan") };
  } catch (error) {
    console.error("Error al generar el plan:", errorMessage(error));
    throw error;
  }
};

export const getPlans = async (): Promise<TrainingPlan[]> => {
  try {
    const response = await api.get<unknown>("/plans");
    return contract(response.data, isTrainingPlanList, "TrainingPlan[]");
  } catch (error) {
    console.error("Error al obtener los planes:", errorMessage(error));
    throw error;
  }
};

export const getActivePlan = async (): Promise<TrainingPlan | null> => {
  try {
    const response = await api.get<unknown>("/plans/active");
    if (response.data === null) return null;
    return contract(response.data, isTrainingPlan, "TrainingPlan");
  } catch (error) {
    console.error("Error al obtener el plan activo:", errorMessage(error));
    throw error;
  }
};

export const getPlanById = async (id: string): Promise<PlanDetail> => {
  try {
    const response = await api.get<unknown>(`/plans/${id}`);
    return contract(response.data, isPlanDetail, "PlanDetail");
  } catch (error) {
    console.error("Error al obtener el detalle del plan:", errorMessage(error));
    throw error;
  }
};

export const updatePlanStatus = async (id: string, status: PlanStatus): Promise<PlanResponse> => {
  try {
    const response = await api.patch<unknown>(`/plans/${id}/status`, { status });
    if (isPlanResponse(response.data)) return response.data;
    return { message: "", plan: contract(response.data, isTrainingPlan, "TrainingPlan") };
  } catch (error) {
    console.error("Error al actualizar el estado del plan:", errorMessage(error));
    throw error;
  }
};

export const getPlanProgress = async (id: string): Promise<PlanProgress> => {
  try {
    const response = await api.get<unknown>(`/plans/${id}/progress`);
    return contract(response.data, isPlanProgress, "PlanProgress");
  } catch (error) {
    console.error("Error al recuperar el progreso del plan:", errorMessage(error));
    throw error;
  }
};
