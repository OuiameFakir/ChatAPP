'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useSocket } from '@/context/SocketContext';
import { useMessages } from '@/hooks/useMessages';
import MessageList from '@/components/chat/MessageList';
import MessageInput from '@/components/chat/MessageInput';
import Avatar from '@/components/ui/Avatar';
import api from '@/lib/api';
import { Room } from '@/lib/types';

export default function ChatRoomPage() {
  const { roomId } = useParams<{ roomId: string }>();
  const { user } = useAuth();
  const { socket, isConnected } = useSocket();
  const { messages, loading, typingUsers, sendMessage, startTyping, stopTyping } = useMessages(roomId, socket);
  const [room, setRoom] = useState<Room | null>(null);
  const [onlineMembers, setOnlineMembers] = useState<Set<string>>(new Set());

  // Load room info
  useEffect(() => {
    api.get(`/rooms/${roomId}`).then(({ data }) => {
      setRoom(data.room);
      const onlineIds = new Set<string>(
        data.room.members.filter((m: { isOnline: boolean; _id: string }) => m.isOnline).map((m: { _id: string }) => m._id)
      );
      setOnlineMembers(onlineIds);
    });
  }, [roomId]);

  // Join/leave socket room
  useEffect(() => {
    if (!socket || !isConnected) return;
    socket.emit('room:join', { roomId });
    return () => { socket.emit('room:leave', { roomId }); };
  }, [socket, isConnected, roomId]);

  // Track presence from socket events
  useEffect(() => {
    if (!socket) return;
    const onOnline = ({ userId }: { userId: string }) => setOnlineMembers((prev) => new Set(Array.from(prev).concat(userId)));
    const onOffline = ({ userId }: { userId: string }) => setOnlineMembers((prev) => { const s = new Set(prev); s.delete(userId); return s; });
    socket.on('user:online', onOnline);
    socket.on('user:offline', onOffline);
    return () => { socket.off('user:online', onOnline); socket.off('user:offline', onOffline); };
  }, [socket]);

  if (!user) return null;

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-gray-800 px-5 py-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-gray-500">#</span>
            <h1 className="font-semibold text-white">{room?.name ?? '…'}</h1>
            {!isConnected && (
              <span className="rounded-full bg-yellow-500/20 px-2 py-0.5 text-[10px] font-medium text-yellow-400">
                Reconnecting…
              </span>
            )}
          </div>
          {room?.description && (
            <p className="mt-0.5 text-xs text-gray-500">{room.description}</p>
          )}
        </div>

        {/* Online members */}
        <div className="flex items-center gap-1.5">
          {room?.members.slice(0, 5).map((member) => (
            <Avatar
              key={member._id}
              username={member.username}
              size="sm"
              isOnline={onlineMembers.has(member._id)}
            />
          ))}
          {(room?.members.length ?? 0) > 5 && (
            <span className="text-xs text-gray-500">+{room!.members.length - 5}</span>
          )}
          <span className="ml-1 text-xs text-gray-500">
            {onlineMembers.size} online
          </span>
        </div>
      </header>

      {/* Messages */}
      {loading ? (
        <div className="flex flex-1 items-center justify-center">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        </div>
      ) : (
        <MessageList
          messages={messages}
          currentUserId={user._id}
          typingUsers={typingUsers}
        />
      )}

      {/* Input */}
      <MessageInput
        onSend={sendMessage}
        onTypingStart={startTyping}
        onTypingStop={stopTyping}
        disabled={!isConnected}
      />
    </div>
  );
}
