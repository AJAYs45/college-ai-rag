import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { qk } from '@/api/queryClient';
import { useToast } from '@/context/ToastContext';
import {
  createGrievance,
  getGrievance,
  listGrievances,
  updateGrievanceStatus,
} from '@/services/grievance.service';
import type {
  GrievanceCreate,
  GrievanceOut,
  GrievanceStatusUpdate,
} from '@/types/api';

/** Students receive only their own rows; teachers and admins receive all. */
export function useGrievances() {
  return useQuery({
    queryKey: qk.grievances.list(),
    queryFn: listGrievances,
  });
}

export function useGrievance(grievanceId: string | undefined) {
  return useQuery({
    queryKey: qk.grievances.detail(grievanceId ?? 'none'),
    queryFn: () => getGrievance(grievanceId as string),
    enabled: Boolean(grievanceId),
  });
}

/** Student role only (403 for staff). */
export function useCreateGrievance() {
  const queryClient = useQueryClient();
  const toast = useToast();

  return useMutation<GrievanceOut, unknown, GrievanceCreate>({
    mutationFn: (payload) => createGrievance(payload),
    onSuccess: (grievance) => {
      queryClient.setQueryData(qk.grievances.detail(grievance.id), grievance);
      void queryClient.invalidateQueries({ queryKey: qk.grievances.all });
      toast.success(`Submitted as ${grievance.reference_code}`, {
        description: `Routed to ${grievance.routed_to}. Keep the reference code for follow-ups.`,
      });
    },
    onError: (error) => toast.fromError(error, "Couldn't submit your grievance"),
  });
}

/** Teacher/admin only. */
export function useUpdateGrievanceStatus() {
  const queryClient = useQueryClient();
  const toast = useToast();

  return useMutation<
    GrievanceOut,
    unknown,
    { id: string; update: GrievanceStatusUpdate }
  >({
    mutationFn: ({ id, update }) => updateGrievanceStatus(id, update),
    onSuccess: (grievance) => {
      queryClient.setQueryData(qk.grievances.detail(grievance.id), grievance);
      void queryClient.invalidateQueries({ queryKey: qk.grievances.all });
      toast.success(`${grievance.reference_code} updated`);
    },
    onError: (error) => toast.fromError(error, "Couldn't update the status"),
  });
}
