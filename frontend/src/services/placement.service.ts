/**
 * Placements, internships and scholarships — backend/app/api/placements.py
 *
 * Scope note: these are *listings* only. The backend has no application,
 * "applied companies", interview-status or preparation-progress tracking, so
 * the Placement page presents opportunities and eligibility rather than a
 * personal pipeline.
 */
import { cleanParams, get, post } from '@/api/client';
import { endpoints } from '@/api/endpoints';
import type {
  InternshipCreate,
  InternshipOut,
  PlacementCreate,
  PlacementOut,
  ScholarshipCreate,
  ScholarshipOut,
} from '@/types/api';

export async function listPlacements(
  department?: string,
): Promise<PlacementOut[]> {
  return get<PlacementOut[]>(endpoints.placements.list, {
    params: cleanParams({ department }),
  });
}

/** Teacher/admin only. */
export async function createPlacement(
  payload: PlacementCreate,
): Promise<PlacementOut> {
  return post<PlacementOut>(endpoints.placements.create, payload);
}

export async function listInternships(
  department?: string,
): Promise<InternshipOut[]> {
  return get<InternshipOut[]>(endpoints.internships.list, {
    params: cleanParams({ department }),
  });
}

/** Teacher/admin only. */
export async function createInternship(
  payload: InternshipCreate,
): Promise<InternshipOut> {
  return post<InternshipOut>(endpoints.internships.create, payload);
}

export async function listScholarships(): Promise<ScholarshipOut[]> {
  return get<ScholarshipOut[]>(endpoints.scholarships.list);
}

/** Teacher/admin only. */
export async function createScholarship(
  payload: ScholarshipCreate,
): Promise<ScholarshipOut> {
  return post<ScholarshipOut>(endpoints.scholarships.create, payload);
}
