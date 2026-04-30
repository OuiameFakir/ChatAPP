'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { Room } from '@/lib/types';
import Avatar from '@/components/ui/Avatar';
import CreateRoomModal from './CreateRoomModal';

interface Props {
  rooms: Room[];
  onCreateRoom: (name: string, description: string) => Promise<unknown>;
  onJoinRoom: (roomId: string) => Promise<unknown>;
  currentUserId: string;
}

export default function Sidebar({ rooms, onCreateRoom, onJoinRoom, currentUserId }: Props) {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const [showCreateModal, setShowCreateModal] = useState(false);

  const isMember = (room: Room) => room.members.some((m) => m._id === currentUserId);

  return (
    <>
      <aside className="flex h-full w-64 flex-col border-r border-gray-800 bg-gray-950">
        {/* App header */}
        <div className="flex items-center gap-2 border-b border-gray-800 px-4 py-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-500 text-sm font-bold text-white">
            C
          </div>
          <span className="font-semibold text-white">ChatApp</span>
        </div>

        {/* Rooms list */}
        <div className="flex-1 overflow-y-auto py-2">
          <div className="mb-1 flex items-center justify-between px-4 py-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Rooms
            </span>
            <button
              onClick={() => setShowCreateModal(true)}
              className="rounded p-0.5 text-gray-500 hover:text-gray-300 hover:bg-gray-800 transition"
              title="Create room"
            >
              <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                <path d="M10.75 4.75a.75.75 0 0 0-1.5 0v4.5h-4.5a.75.75 0 0 0 0 1.5h4.5v4.5a.75.75 0 0 0 1.5 0v-4.5h4.5a.75.75 0 0 0 0-1.5h-4.5v-4.5z" />
              </svg>
            </button>
          </div>

          {rooms.map((room) => {
            const active = pathname === `/rooms/${room._id}`;
            const member = isMember(room);
            return (
              <div key={room._id} className="group flex items-center gap-1 px-2">
                <Link
                  href={`/rooms/${room._id}`}
                  className={`flex flex-1 items-center gap-2 rounded-lg px-2 py-1.5 text-sm transition ${
                    active
                      ? 'bg-brand-500/20 text-brand-400 font-medium'
                      : 'text-gray-400 hover:bg-gray-800 hover:text-gray-200'
                  }`}
                >
                  <span className="text-gray-500">#</span>
                  <span className="truncate">{room.name}</span>
                </Link>
                {!member && (
                  <button
                    onClick={() => onJoinRoom(room._id)}
                    className="hidden group-hover:flex rounded px-1.5 py-0.5 text-[10px] font-medium text-brand-400 hover:bg-brand-500/20 transition"
                  >
                    Join
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* User footer */}
        <div className="border-t border-gray-800 p-3">
          <div className="flex items-center gap-3">
            <Avatar username={user?.username || '?'} size="sm" isOnline={user?.isOnline ?? true} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-gray-200">{user?.username}</p>
              <p className="truncate text-xs text-gray-500">{user?.email}</p>
            </div>
            <button
              onClick={logout}
              className="shrink-0 rounded p-1.5 text-gray-500 hover:bg-gray-800 hover:text-gray-300 transition"
              title="Sign out"
            >
              <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M3 4.25A2.25 2.25 0 0 1 5.25 2h5.5A2.25 2.25 0 0 1 13 4.25v2a.75.75 0 0 1-1.5 0v-2a.75.75 0 0 0-.75-.75h-5.5a.75.75 0 0 0-.75.75v11.5c0 .414.336.75.75.75h5.5a.75.75 0 0 0 .75-.75v-2a.75.75 0 0 1 1.5 0v2A2.25 2.25 0 0 1 10.75 18h-5.5A2.25 2.25 0 0 1 3 15.75V4.25z" clipRule="evenodd" />
                <path fillRule="evenodd" d="M6 10a.75.75 0 0 1 .75-.75h9.546l-1.048-1.04a.75.75 0 0 1 1.05-1.073l2.5 2.5a.75.75 0 0 1 0 1.073l-2.5 2.5a.75.75 0 1 1-1.05-1.072L16.296 10.75H6.75A.75.75 0 0 1 6 10z" clipRule="evenodd" />
              </svg>
            </button>
          </div>
        </div>
      </aside>

      {showCreateModal && (
        <CreateRoomModal
          onClose={() => setShowCreateModal(false)}
          onCreate={onCreateRoom}
        />
      )}
    </>
  );
}
