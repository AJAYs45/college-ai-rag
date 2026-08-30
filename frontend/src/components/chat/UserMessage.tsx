import { motion } from 'framer-motion';
import { Mic } from 'lucide-react';

import { chatMessage } from '@/animations/variants';
import { Avatar } from '@/components/ui/Avatar';
import type { ChatTurn } from '@/types/chat';
import { formatTime } from '@/utils/format';

export interface UserMessageProps {
  turn: ChatTurn;
  name: string;
}

export function UserMessage({ turn, name }: UserMessageProps) {
  return (
    <motion.div
      variants={chatMessage}
      initial="initial"
      animate="animate"
      className="flex justify-end gap-3 sm:gap-4"
    >
      <div className="flex min-w-0 max-w-[85%] flex-col items-end sm:max-w-[78%]">
        <div className="mb-1.5 flex items-center gap-2">
          {turn.viaVoice ? (
            <span
              className="inline-flex items-center gap-1 text-[11.5px] text-ink-faint"
              title="Transcribed from your voice"
            >
              <Mic className="h-3 w-3" aria-hidden />
              voice
            </span>
          ) : null}
          <span className="text-[11.5px] text-ink-faint">
            {formatTime(turn.createdAt)}
          </span>
          <span className="text-[13px] font-semibold text-ink">You</span>
        </div>

        <div className="rounded-2xl rounded-tr-md bg-gradient-brand px-4 py-3 text-[14.5px] leading-relaxed text-white shadow-soft">
          <p className="whitespace-pre-wrap break-words">{turn.content}</p>
        </div>
      </div>

      <Avatar name={name} size="sm" className="mt-0.5" />
    </motion.div>
  );
}
