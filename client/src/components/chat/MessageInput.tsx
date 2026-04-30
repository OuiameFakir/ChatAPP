'use client';

import { useState, KeyboardEvent, useRef, useCallback } from 'react';

interface Props {
  onSend: (content: string) => void;
  onTypingStart: () => void;
  onTypingStop: () => void;
  disabled?: boolean;
}

export default function MessageInput({ onSend, onTypingStart, onTypingStop, disabled }: Props) {
  const [text, setText] = useState('');
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isTyping = useRef(false);

  const handleTyping = useCallback(() => {
    if (!isTyping.current) {
      isTyping.current = true;
      onTypingStart();
    }
    if (typingTimer.current) clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => {
      isTyping.current = false;
      onTypingStop();
    }, 1500);
  }, [onTypingStart, onTypingStop]);

  const handleSend = () => {
    const trimmed = text.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setText('');
    if (typingTimer.current) clearTimeout(typingTimer.current);
    isTyping.current = false;
    onTypingStop();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="border-t border-gray-800 p-4">
      <div className="flex items-end gap-3 rounded-xl border border-gray-700 bg-gray-900 px-4 py-3 focus-within:border-brand-500 transition">
        <textarea
          rows={1}
          className="flex-1 resize-none bg-transparent text-sm text-gray-100 placeholder-gray-500 focus:outline-none max-h-32"
          placeholder="Message…"
          value={text}
          disabled={disabled}
          onChange={(e) => {
            setText(e.target.value);
            handleTyping();
          }}
          onKeyDown={handleKeyDown}
          style={{ minHeight: '24px' }}
        />
        <button
          onClick={handleSend}
          disabled={!text.trim() || disabled}
          className="shrink-0 rounded-lg bg-brand-500 p-2 text-white transition hover:bg-brand-600 disabled:opacity-40 disabled:cursor-not-allowed"
          aria-label="Send message"
        >
          <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
            <path d="M3.105 3.105a1 1 0 0 1 1.265-.13l13 7.5a1 1 0 0 1 0 1.75l-13 7.5A1 1 0 0 1 3 18.75V14.5l7.5-4.5L3 5.5V1.25a1 1 0 0 1 .105-.145z" />
          </svg>
        </button>
      </div>
      <p className="mt-1.5 text-center text-[10px] text-gray-600">
        Enter to send · Shift+Enter for new line
      </p>
    </div>
  );
}
