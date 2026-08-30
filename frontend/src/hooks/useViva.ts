import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { qk } from '@/api/queryClient';
import { useToast } from '@/context/ToastContext';
import { generateVivaSet, getVivaSet } from '@/services/viva.service';
import type { VivaGenerateRequest, VivaSetOut } from '@/types/api';
import { vivaIndex } from '@/utils/localIndex';

export function useVivaSet(vivaSetId: string | undefined) {
  return useQuery({
    queryKey: qk.viva.detail(vivaSetId ?? 'none'),
    queryFn: () => getVivaSet(vivaSetId as string),
    enabled: Boolean(vivaSetId),
  });
}

/**
 * Any signed-in role may generate a set for themselves.
 *
 * There is no list endpoint, so the new id is written to a local index (see
 * utils/localIndex.ts) purely so the user can find it again on this device.
 */
export function useGenerateVivaSet() {
  const queryClient = useQueryClient();
  const toast = useToast();

  return useMutation<VivaSetOut, unknown, VivaGenerateRequest>({
    mutationFn: (payload) => generateVivaSet(payload),
    onSuccess: (set) => {
      queryClient.setQueryData(qk.viva.detail(set.id), set);
      vivaIndex.remember({
        id: set.id,
        title: set.experiment,
        subtitle: [set.subject, set.lab].filter(Boolean).join(' · '),
        createdAt: set.created_at,
      });
      toast.success('Viva questions ready', {
        description: set.grounded
          ? `${set.questions.length} questions from your lab material.`
          : `${set.questions.length} questions — no matching lab manual was found, so these are general.`,
      });
    },
    onError: (error) => toast.fromError(error, "Couldn't generate viva questions"),
  });
}
