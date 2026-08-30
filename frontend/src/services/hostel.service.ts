/**
 * Hostel & campus — backend/app/api/hostel.py
 *
 * Scope note: this is a categorised information library (rules, fees, timings,
 * mess, warden, facilities). The backend models no rooms, allocations or
 * maintenance requests; hostel *complaints* are handled by the grievance
 * module (category = "hostel").
 */
import { cleanParams, get, post } from '@/api/client';
import { endpoints } from '@/api/endpoints';
import type {
  HostelCategory,
  HostelInfoCreate,
  HostelInfoOut,
} from '@/types/api';

export async function listHostelInfo(
  category?: HostelCategory,
): Promise<HostelInfoOut[]> {
  return get<HostelInfoOut[]>(endpoints.hostel.list, {
    params: cleanParams({ category }),
  });
}

/** Admin only — stricter than the other modules, which allow teachers too. */
export async function createHostelInfo(
  payload: HostelInfoCreate,
): Promise<HostelInfoOut> {
  return post<HostelInfoOut>(endpoints.hostel.create, payload);
}
