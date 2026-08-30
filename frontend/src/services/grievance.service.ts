/**
 * Grievances — backend/app/api/grievances.py
 *
 * The most complete module in the backend: create (students only), list
 * (scoped to own records for students, all records for staff), fetch one, and
 * a staff-only status transition.
 */
import { get, patch, post } from '@/api/client';
import { endpoints } from '@/api/endpoints';
import type {
  GrievanceCreate,
  GrievanceOut,
  GrievanceStatusUpdate,
} from '@/types/api';

/**
 * Student role only. The backend assigns `reference_code` and auto-routes to a
 * department via its ROUTING_MAP, both of which come back on the response.
 */
export async function createGrievance(
  payload: GrievanceCreate,
): Promise<GrievanceOut> {
  return post<GrievanceOut>(endpoints.grievances.create, {
    category: payload.category,
    subject: payload.subject,
    description: payload.description,
    priority: payload.priority ?? 'medium',
  });
}

/** Students see only their own; teachers and admins see every grievance. */
export async function listGrievances(): Promise<GrievanceOut[]> {
  return get<GrievanceOut[]>(endpoints.grievances.list);
}

export async function getGrievance(
  grievanceId: string,
): Promise<GrievanceOut> {
  return get<GrievanceOut>(endpoints.grievances.detail(grievanceId));
}

/** Teacher/admin only. */
export async function updateGrievanceStatus(
  grievanceId: string,
  payload: GrievanceStatusUpdate,
): Promise<GrievanceOut> {
  return patch<GrievanceOut>(endpoints.grievances.updateStatus(grievanceId), {
    status: payload.status,
    resolution_note: payload.resolution_note ?? null,
  });
}
