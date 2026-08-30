/**
 * Viva — backend/app/api/viva.py
 *
 * Scope note: the backend generates a *study set* of questions with model
 * answers and common mistakes. It does not conduct an interactive interview,
 * does not accept or evaluate a student's answer, and produces no score or
 * feedback. Any role may generate a set for themselves.
 */
import { get, post } from '@/api/client';
import { endpoints } from '@/api/endpoints';
import type { VivaGenerateRequest, VivaSetOut } from '@/types/api';

export async function generateVivaSet(
  payload: VivaGenerateRequest,
): Promise<VivaSetOut> {
  return post<VivaSetOut>(endpoints.viva.generate, {
    department: payload.department,
    subject: payload.subject,
    lab: payload.lab ?? null,
    experiment: payload.experiment,
    num_questions: payload.num_questions ?? 15,
  });
}

export async function getVivaSet(vivaSetId: string): Promise<VivaSetOut> {
  return get<VivaSetOut>(endpoints.viva.detail(vivaSetId));
}
