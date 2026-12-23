import api from "./api";
import type {
  AssignedExerciseDetail,
  ExerciseHistory,
  HistoryPatchInput,
  HistoryUpdateResponse,
  SetInput,
  WorkoutDetail,
  WorkoutProgress,
  RegisterSetResponse,
} from "../types/sport.types";
import {
  contract,
  isAssignedExerciseDetail,
  isExerciseHistoryList,
  isHistoryUpdateResponse,
  isRegisterSetResponse,
  isWorkoutDetail,
  isWorkoutProgress,
} from "../types/sport.contracts";

const errorMessage = (error: unknown) => error instanceof Error ? error.message : "Error desconocido";

export const getWorkoutById = async (id: string): Promise<WorkoutDetail> => {
  try {
    const response = await api.get<unknown>(`/workouts/${id}`);
    return contract(response.data, isWorkoutDetail, "WorkoutDetail");
  } catch (error) {
    console.error("Error al obtener el entrenamiento:", errorMessage(error));
    throw error;
  }
};

export const getWorkoutExerciseById = async (id: string): Promise<AssignedExerciseDetail> => {
  try {
    const response = await api.get<unknown>(`/workout-exercises/${id}`);
    return contract(response.data, isAssignedExerciseDetail, "AssignedExerciseDetail");
  } catch (error) {
    console.error("Error al obtener el ejercicio programado:", errorMessage(error));
    throw error;
  }
};

export const registerSet = async (id: string, setData: SetInput): Promise<RegisterSetResponse> => {
  try {
    const response = await api.post<unknown>(`/workout-exercises/${id}/sets`, setData);
    return contract(response.data, isRegisterSetResponse, "RegisterSetResponse");
  } catch (error) {
    console.error("Error al registrar la serie:", errorMessage(error));
    throw error;
  }
};

export const getExerciseHistory = async (id: string): Promise<ExerciseHistory[]> => {
  try {
    const response = await api.get<unknown>(`/workout-exercises/${id}/history`);
    return contract(response.data, isExerciseHistoryList, "ExerciseHistory[]");
  } catch (error) {
    console.error("Error al obtener el historial del ejercicio:", errorMessage(error));
    throw error;
  }
};

export const getGlobalExerciseHistory = async (id: string): Promise<ExerciseHistory[]> => {
  try {
    const response = await api.get<unknown>(`/exercises/${id}/history`);
    return contract(response.data, isExerciseHistoryList, "ExerciseHistory[]");
  } catch (error) {
    console.error("Error al obtener el historial global del ejercicio:", errorMessage(error));
    throw error;
  }
};

export const getWorkoutProgress = async (id: string): Promise<WorkoutProgress> => {
  try {
    const response = await api.get<unknown>(`/workouts/${id}/progress`);
    return contract(response.data, isWorkoutProgress, "WorkoutProgress");
  } catch (error) {
    console.error("Error al recuperar el progreso del entrenamiento:", errorMessage(error));
    throw error;
  }
};

export const updateExerciseHistory = async (
  id: string,
  expectedVersion: string,
  metrics: HistoryPatchInput,
): Promise<HistoryUpdateResponse> => {
  const response = await api.patch<unknown>(`/exercise-history/${id}`, metrics, { params: { expectedVersion } });
  return contract(response.data, isHistoryUpdateResponse, "HistoryUpdateResponse");
};
