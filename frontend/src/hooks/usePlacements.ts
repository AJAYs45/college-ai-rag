import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { qk } from '@/api/queryClient';
import { useToast } from '@/context/ToastContext';
import {
  createInternship,
  createPlacement,
  createScholarship,
  listInternships,
  listPlacements,
  listScholarships,
} from '@/services/placement.service';
import type {
  InternshipCreate,
  InternshipOut,
  PlacementCreate,
  PlacementOut,
  ScholarshipCreate,
  ScholarshipOut,
} from '@/types/api';

export function usePlacements(department?: string) {
  const trimmed = department?.trim() || undefined;

  return useQuery({
    queryKey: qk.placements.list(trimmed),
    queryFn: () => listPlacements(trimmed),
  });
}

export function useInternships(department?: string) {
  const trimmed = department?.trim() || undefined;

  return useQuery({
    queryKey: qk.internships.list(trimmed),
    queryFn: () => listInternships(trimmed),
  });
}

export function useScholarships() {
  return useQuery({
    queryKey: qk.scholarships.list(),
    queryFn: listScholarships,
  });
}

/** Teacher/admin only. */
export function useCreatePlacement() {
  const queryClient = useQueryClient();
  const toast = useToast();

  return useMutation<PlacementOut, unknown, PlacementCreate>({
    mutationFn: (payload) => createPlacement(payload),
    onSuccess: (placement) => {
      void queryClient.invalidateQueries({ queryKey: qk.placements.all });
      toast.success(`${placement.company_name} published`, {
        description: 'Eligible students will see it on their placement board.',
      });
    },
    onError: (error) => toast.fromError(error, "Couldn't publish the opening"),
  });
}

/** Teacher/admin only. */
export function useCreateInternship() {
  const queryClient = useQueryClient();
  const toast = useToast();

  return useMutation<InternshipOut, unknown, InternshipCreate>({
    mutationFn: (payload) => createInternship(payload),
    onSuccess: (internship) => {
      void queryClient.invalidateQueries({ queryKey: qk.internships.all });
      toast.success(`${internship.company_name} published`);
    },
    onError: (error) => toast.fromError(error, "Couldn't publish the internship"),
  });
}

/** Teacher/admin only. */
export function useCreateScholarship() {
  const queryClient = useQueryClient();
  const toast = useToast();

  return useMutation<ScholarshipOut, unknown, ScholarshipCreate>({
    mutationFn: (payload) => createScholarship(payload),
    onSuccess: (scholarship) => {
      void queryClient.invalidateQueries({ queryKey: qk.scholarships.all });
      toast.success(`${scholarship.name} published`);
    },
    onError: (error) => toast.fromError(error, "Couldn't publish the scholarship"),
  });
}
