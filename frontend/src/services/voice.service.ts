/**
 * Voice assistant — backend/app/api/voice.py
 *
 * Requires STT_PROVIDER / TTS_PROVIDER to be configured with a real OPENAI_API_KEY
 * in the backend .env. Without one the endpoint returns 502 ("Speech-to-text
 * failed"), which the UI surfaces as a clear, non-fatal message.
 */
import { API_BASE_URL, post } from '@/api/client';
import { endpoints } from '@/api/endpoints';
import type { VoiceQueryPayload, VoiceQueryResponse } from '@/types/api';

/**
 * A recorded Blob must be appended with an explicit filename, otherwise
 * FastAPI does not bind it to its `UploadFile` parameter and responds 422.
 */
export async function sendVoiceQuery(
  payload: VoiceQueryPayload,
): Promise<VoiceQueryResponse> {
  const form = new FormData();
  const extension = payload.audio.type.includes('mp4') ? 'mp4' : 'webm';
  form.append('audio', payload.audio, `recording.${extension}`);
  if (payload.session_id) form.append('session_id', payload.session_id);
  form.append('language', payload.language ?? 'auto');
  form.append('respond_with_audio', String(payload.respond_with_audio ?? false));

  return post<VoiceQueryResponse>(endpoints.voice.query, form, {
    timeout: 5 * 60_000, // transcription + retrieval + generation
  });
}

/**
 * Builds a playable URL for a synthesised reply.
 *
 * The backend returns a server-side filesystem path in `audio_response_path`,
 * while `GET /voice/audio/{filename}` expects only the basename — so it has to
 * be stripped here.
 *
 * Caveat: that route is NOT behind an auth dependency, so a plain <audio src>
 * works. If it is ever protected, this must switch to an authorised fetch +
 * object URL.
 */
export function buildAudioUrl(audioResponsePath: string): string {
  const filename = audioResponsePath.split(/[\\/]/).pop() ?? audioResponsePath;
  return `${API_BASE_URL}${endpoints.voice.audio(encodeURIComponent(filename))}`;
}

/** Whether this browser can record audio at all (needs HTTPS or localhost). */
export function isRecordingSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.mediaDevices?.getUserMedia === 'function' &&
    typeof window.MediaRecorder !== 'undefined'
  );
}
