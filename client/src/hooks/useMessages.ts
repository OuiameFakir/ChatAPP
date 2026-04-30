import { useState, useEffect, useCallback } from 'react';
import { Socket } from 'socket.io-client';
import api from '@/lib/api';
import { Message } from '@/lib/types';

export function useMessages(roomId: string, socket: Socket | null) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [typingUsers, setTypingUsers] = useState<Map<string, string>>(new Map());

  // Load history via REST (fallback / initial load)
  const loadHistory = useCallback(async () => {
    try {
      const { data } = await api.get(`/messages/${roomId}`);
      setMessages(data.messages);
    } catch {
      // Socket backfill handles this too
    } finally {
      setLoading(false);
    }
  }, [roomId]);

  useEffect(() => {
    setMessages([]);
    setLoading(true);
    loadHistory();
  }, [roomId, loadHistory]);

  // Socket event listeners
  useEffect(() => {
    if (!socket) return;

    const onHistory = ({ roomId: rid, messages: msgs }: { roomId: string; messages: Message[] }) => {
      if (rid === roomId) {
        setMessages(msgs);
        setLoading(false);
      }
    };

    const onNew = ({ message }: { message: Message }) => {
      if (message.room === roomId) {
        setMessages((prev) => [...prev, message]);
      }
    };

    const onTyping = ({ roomId: rid, userId, username, isTyping }: { roomId: string; userId: string; username: string; isTyping: boolean }) => {
      if (rid !== roomId) return;
      setTypingUsers((prev) => {
        const next = new Map(prev);
        if (isTyping) next.set(userId, username);
        else next.delete(userId);
        return next;
      });
    };

    socket.on('room:history', onHistory);
    socket.on('message:new', onNew);
    socket.on('typing:update', onTyping);

    return () => {
      socket.off('room:history', onHistory);
      socket.off('message:new', onNew);
      socket.off('typing:update', onTyping);
    };
  }, [socket, roomId]);

  const sendMessage = (content: string) => {
    socket?.emit('message:send', { roomId, content });
  };

  const startTyping = () => socket?.emit('typing:start', { roomId });
  const stopTyping = () => socket?.emit('typing:stop', { roomId });

  return { messages, loading, typingUsers, sendMessage, startTyping, stopTyping };
}
