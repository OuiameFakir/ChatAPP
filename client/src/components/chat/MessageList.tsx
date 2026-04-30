'use client';

import { useEffect, useRef } from 'react';
import { Message } from '@/lib/types';
import MessageBubble from './MessageBubble';

interface Props {
  messages: Message[];
  currentUserId: string;
  typingUsers: Map<string, string>;
}

export default function MessageList({ messages, currentUserId, typingUsers }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typingUsers]);

  return (
    <div className="flex-1 overflow-y-auto px-4 py-4 space-y-1">
      {messages.map((msg, i) => {
        const prev = messages[i - 1];
        const showAvatar = !prev || prev.sender._id !== msg.sender._id || prev.type === 'system';
        return (
          <MessageBubble
            key={msg._id}
            message={msg}
            isMine={msg.sender._id === currentUserId}
            showAvatar={showAvatar}
          />
        );
      })}

      {/* Typing indicator */}
      {typingUsers.size > 0 && (
        <div className="flex items-end gap-2">
          <div className="w-9" />
          <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-sm bg-gray-800 px-4 py-3">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className="h-1.5 w-1.5 rounded-full bg-gray-400 animate-bounce"
                style={{ animationDelay: `${i * 150}ms` }}
              />
            ))}
          </div>
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  );
}
