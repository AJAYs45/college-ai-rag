import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { qk } from '@/api/queryClient';
import { useToast } from '@/context/ToastContext';
import { createHostelInfo, listHostelInfo } from '@/services/hostel.service';
import type {
  HostelCategory,
  HostelInfoCreate,
  HostelInfoOut,
} from '@/types/api';

export function useHostelInfo(category?: HostelCategory) {
  return useQuery({
    queryKey: qk.hostel.list(category),
    queryFn: () => listHostelInfo(category),
  });
}

/** Admin only — stricter than the other modules, which also allow teachers. */
export function useCreateHostelInfo() {
  const queryClient = useQueryClient();
  const toast = useToast();

  return useMutation<HostelInfoOut, unknown, HostelInfoCreate>({
    mutationFn: (payload) => createHostelInfo(payload),
    onSuccess: (info) => {
      void queryClient.invalidateQueries({ queryKey: qk.hostel.all });
      toast.success(`"${info.title}" published`);
    },
    onError: (error) => toast.fromError(error, "Couldn't publish the entry"),
  });
}
