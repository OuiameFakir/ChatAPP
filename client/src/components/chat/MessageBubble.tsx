import { format, isToday, isYesterday } from 'date-fns';
import Avatar from '@/components/ui/Avatar';
import { Message } from '@/lib/types';

interface Props {
  message: Message;
  isMine: boolean;
  showAvatar: boolean;
}

function formatTimestamp(date: string) {
  const d = new Date(date);
  if (isToday(d)) return format(d, 'HH:mm');
  if (isYesterday(d)) return `Yesterday ${format(d, 'HH:mm')}`;
  return format(d, 'MMM d, HH:mm');
}

export default function MessageBubble({ message, isMine, showAvatar }: Props) {
  if (message.type === 'system') {
    return (
      <div className="flex justify-center py-1">
        <span className="rounded-full bg-gray-800 px-3 py-0.5 text-xs text-gray-500">
          {message.content}
        </span>
      </div>
    );
  }

  return (
    <div className={`flex items-end gap-2 ${isMine ? 'flex-row-reverse' : 'flex-row'}`}>
      {/* Avatar space — always reserve it for alignment */}
      <div className="w-9 shrink-0">
        {showAvatar && !isMine && (
          <Avatar username={message.sender?.username || '?'} size="sm" />
        )}
      </div>

      <div className={`max-w-[70%] space-y-1 ${isMine ? 'items-end' : 'items-start'} flex flex-col`}>
        {showAvatar && !isMine && (
          <span className="text-xs font-medium text-gray-400">{message.sender?.username || 'Unknown'}</span>
        )}
        <div
          className={`rounded-2xl px-4 py-2 text-sm leading-relaxed ${
            isMine
              ? 'rounded-br-sm bg-brand-500 text-white'
              : 'rounded-bl-sm bg-gray-800 text-gray-100'
          }`}
        >
          {message.content}
        </div>
        <span className="text-[10px] text-gray-600">{formatTimestamp(message.createdAt)}</span>
      </div>
    </div>
  );
}
