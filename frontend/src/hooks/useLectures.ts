import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { qk } from '@/api/queryClient';
import { useToast } from '@/context/ToastContext';
import {
  generateNotes,
  getLecture,
  uploadLecture,
} from '@/services/lectures.service';
import type {
  LectureOut,
  LectureUploadPayload,
  NotesRequest,
  NotesResponse,
} from '@/types/api';
import { lectureIndex } from '@/utils/localIndex';

/** Teacher/admin only — the backend gates GET /lectures/{id} with CAN_UPLOAD. */
export function useLecture(lectureId: string | undefined, enabled = true) {
  return useQuery({
    queryKey: qk.lectures.detail(lectureId ?? 'none'),
    queryFn: () => getLecture(lectureId as string),
    enabled: Boolean(lectureId) && enabled,
  });
}

export interface UploadLectureVariables {
  payload: LectureUploadPayload;
  onProgress?: (percent: number) => void;
}

/**
 * Teacher/admin only. Speech-to-text runs inside the request, so this can take
 * minutes for a long recording — the service raises the axios timeout to 10
 * minutes and the page keeps a progress panel on screen throughout.
 */
export function useUploadLecture() {
  const queryClient = useQueryClient();
  const toast = useToast();

  return useMutation<LectureOut, unknown, UploadLectureVariables>({
    mutationFn: ({ payload, onProgress }) => uploadLecture(payload, onProgress),
    onSuccess: (lecture) => {
      queryClient.setQueryData(qk.lectures.detail(lecture.id), lecture);
      // No list endpoint exists, so remember the id locally to navigate back.
      lectureIndex.remember({
        id: lecture.id,
        title: lecture.title,
        subtitle: [lecture.subject, lecture.department].filter(Boolean).join(' · '),
        createdAt: lecture.created_at,
      });
      void queryClient.invalidateQueries({ queryKey: qk.documents.all });
      toast.success('Lecture transcribed and indexed', {
        description: 'Students can now ask the assistant about it.',
      });
    },
    onError: (error) => toast.fromError(error, "Couldn't process the recording"),
  });
}

/** Any signed-in role. Summarises the stored transcript in the chosen style. */
export function useGenerateNotes(lectureId: string | undefined) {
  const toast = useToast();

  return useMutation<NotesResponse, unknown, NotesRequest>({
    mutationFn: (payload) => generateNotes(lectureId as string, payload),
    onError: (error) => toast.fromError(error, "Couldn't generate notes"),
  });
}
