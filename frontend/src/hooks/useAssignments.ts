import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { qk } from '@/api/queryClient';
import { useToast } from '@/context/ToastContext';
import {
  generateAssignment,
  getAssignment,
  listAssignments,
} from '@/services/assignment.service';
import type { AssignmentGenerateRequest, AssignmentOut } from '@/types/api';

export function useAssignments(subject?: string) {
  const trimmed = subject?.trim() || undefined;

  return useQuery({
    queryKey: qk.assignment.list(trimmed),
    queryFn: () => listAssignments(trimmed),
  });
}

export function useAssignment(assignmentId: string | undefined) {
  return useQuery({
    queryKey: qk.assignment.detail(assignmentId ?? 'none'),
    queryFn: () => getAssignment(assignmentId as string),
    enabled: Boolean(assignmentId),
  });
}

/** Teacher/admin only. */
export function useGenerateAssignment() {
  const queryClient = useQueryClient();
  const toast = useToast();

  return useMutation<AssignmentOut, unknown, AssignmentGenerateRequest>({
    mutationFn: (payload) => generateAssignment(payload),
    onSuccess: (assignment) => {
      queryClient.setQueryData(qk.assignment.detail(assignment.id), assignment);
      void queryClient.invalidateQueries({ queryKey: qk.assignment.all });
      toast.success('Question paper generated', {
        description: `${assignment.questions.length} questions · ${assignment.total_marks} marks.`,
      });
    },
    onError: (error) =>
      toast.fromError(error, "Couldn't generate the question paper"),
  });
}
