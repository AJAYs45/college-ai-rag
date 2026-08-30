import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Copy-to-clipboard with a short-lived "copied" flag for button feedback.
 *
 * Falls back to a hidden textarea + execCommand, because `navigator.clipboard`
 * is unavailable on plain-HTTP origins — which is exactly how this app gets
 * served if the dev server is reached by LAN IP rather than localhost.
 */
export function useCopyToClipboard(resetAfterMs = 2_000) {
  const [copiedValue, setCopiedValue] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    [],
  );

  const copy = useCallback(
    async (value: string): Promise<boolean> => {
      let succeeded = false;

      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(value);
          succeeded = true;
        } else {
          const textarea = document.createElement('textarea');
          textarea.value = value;
          textarea.setAttribute('readonly', '');
          textarea.style.position = 'fixed';
          textarea.style.opacity = '0';
          document.body.appendChild(textarea);
          textarea.select();
          succeeded = document.execCommand('copy');
          document.body.removeChild(textarea);
        }
      } catch {
        succeeded = false;
      }

      if (succeeded) {
        setCopiedValue(value);
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => setCopiedValue(null), resetAfterMs);
      }
      return succeeded;
    },
    [resetAfterMs],
  );

  return { copy, copiedValue, isCopied: copiedValue !== null };
}
