import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { qk } from '@/api/queryClient';
import { useToast } from '@/context/ToastContext';
import {
  deleteDocument,
  listDocuments,
  listNotices,
  uploadDocument,
} from '@/services/documents.service';
import type {
  DocumentListParams,
  DocumentUploadPayload,
  DocumentUploadResponse,
} from '@/types/api';
import { cleanParams } from '@/api/client';

/**
 * The AI knowledge base. Every row here is a chunked + embedded file, which is
 * exactly what the chat assistant retrieves from — so this list doubles as the
 * "what can the assistant answer about" view.
 */
export function useDocuments(params: DocumentListParams = {}) {
  // Normalised so `{}` and `{ subject: '' }` share one cache entry.
  const key = cleanParams({ ...params });

  return useQuery({
    queryKey: qk.documents.list(key),
    queryFn: () => listDocuments(params),
  });
}

/** Chronological notice board — used by the dashboard feed and the documents tab. */
export function useNotices(limit = 20) {
  return useQuery({
    queryKey: qk.notices.list(limit),
    queryFn: () => listNotices(limit),
  });
}

export interface UploadDocumentVariables {
  payload: DocumentUploadPayload;
  onProgress?: (percent: number) => void;
}

/** Teacher/admin only — the backend answers 403 for students. */
export function useUploadDocument() {
  const queryClient = useQueryClient();
  const toast = useToast();

  return useMutation<DocumentUploadResponse, unknown, UploadDocumentVariables>({
    mutationFn: ({ payload, onProgress }) => uploadDocument(payload, onProgress),
    onSuccess: (result) => {
      toast.success(`"${result.document.title}" added to the knowledge base`, {
        description:
          result.chunks_created > 0
            ? `${result.chunks_created} passages indexed — the assistant can answer from it now.`
            : 'Indexing finished with no passages; check the file contents.',
      });
      void queryClient.invalidateQueries({ queryKey: qk.documents.all });
      void queryClient.invalidateQueries({ queryKey: qk.notices.all });
    },
    onError: (error) => toast.fromError(error, "Couldn't upload the document"),
  });
}

/** Teacher/admin only; teachers may remove only their own uploads. */
export function useDeleteDocument() {
  const queryClient = useQueryClient();
  const toast = useToast();

  return useMutation<void, unknown, { id: string; title: string }>({
    mutationFn: ({ id }) => deleteDocument(id),
    onSuccess: (_result, { title }) => {
      toast.success(`Removed "${title}"`, {
        description: 'Its passages are no longer used for answers.',
      });
      void queryClient.invalidateQueries({ queryKey: qk.documents.all });
      void queryClient.invalidateQueries({ queryKey: qk.notices.all });
    },
    onError: (error) => toast.fromError(error, "Couldn't delete the document"),
  });
}
