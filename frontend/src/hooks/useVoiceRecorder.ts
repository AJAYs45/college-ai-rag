import { useCallback, useEffect, useRef, useState } from 'react';

import { isRecordingSupported } from '@/services/voice.service';

const MAX_DURATION_MS = 60_000;

/** Picks a container the browser will actually accept. */
function pickMimeType(): string | undefined {
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4', // Safari
    'audio/ogg;codecs=opus',
  ];
  if (typeof window.MediaRecorder?.isTypeSupported !== 'function') return undefined;
  return candidates.find((type) => window.MediaRecorder.isTypeSupported(type));
}

/**
 * Microphone capture for the voice assistant.
 *
 * `stop()` resolves with the recorded Blob so the caller can hand it straight to
 * `POST /api/v1/voice/query`. Note getUserMedia requires a secure context, so on
 * a plain-HTTP LAN address `isSupported` is true but `start()` will report a
 * permission error — that message is surfaced verbatim.
 */
export function useVoiceRecorder() {
  const [isRecording, setIsRecording] = useState(false);
  const [isPreparing, setIsPreparing] = useState(false);
  const [durationMs, setDurationMs] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const resolveRef = useRef<((blob: Blob | null) => void) | null>(null);

  const teardown = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    recorderRef.current = null;
    setIsRecording(false);
  }, []);

  // Release the mic if the component unmounts mid-recording.
  useEffect(() => () => teardown(), [teardown]);

  const start = useCallback(async () => {
    setError(null);

    if (!isRecordingSupported()) {
      setError('This browser cannot record audio.');
      return false;
    }

    setIsPreparing(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];

      const mimeType = pickMimeType();
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      recorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        const resolve = resolveRef.current;
        resolveRef.current = null;
        teardown();
        resolve?.(blob.size > 0 ? blob : null);
      };

      recorder.start();
      setIsRecording(true);
      setDurationMs(0);

      const startedAt = performance.now();
      timerRef.current = window.setInterval(() => {
        const elapsed = performance.now() - startedAt;
        setDurationMs(elapsed);
        // Hard cap keeps uploads (and transcription cost) sane.
        if (elapsed >= MAX_DURATION_MS && recorderRef.current?.state === 'recording') {
          recorderRef.current.stop();
        }
      }, 100);

      return true;
    } catch (cause) {
      teardown();
      const message =
        cause instanceof DOMException && cause.name === 'NotAllowedError'
          ? 'Microphone access was blocked. Allow it in your browser settings.'
          : cause instanceof Error
            ? cause.message
            : 'Could not start recording.';
      setError(message);
      return false;
    } finally {
      setIsPreparing(false);
    }
  }, [teardown]);

  const stop = useCallback(async (): Promise<Blob | null> => {
    const recorder = recorderRef.current;
    if (!recorder || recorder.state === 'inactive') {
      teardown();
      return null;
    }

    return new Promise<Blob | null>((resolve) => {
      resolveRef.current = resolve;
      recorder.stop();
    });
  }, [teardown]);

  /** Abandons the take without producing a Blob. */
  const cancel = useCallback(() => {
    const recorder = recorderRef.current;
    resolveRef.current = null;
    if (recorder && recorder.state !== 'inactive') {
      recorder.onstop = () => teardown();
      recorder.stop();
    } else {
      teardown();
    }
    setDurationMs(0);
  }, [teardown]);

  return {
    isSupported: isRecordingSupported(),
    isRecording,
    isPreparing,
    durationMs,
    maxDurationMs: MAX_DURATION_MS,
    error,
    start,
    stop,
    cancel,
  };
}
