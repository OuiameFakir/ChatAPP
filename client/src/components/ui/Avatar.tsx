interface AvatarProps {
  username: string;
  size?: 'sm' | 'md' | 'lg';
  isOnline?: boolean;
}

const sizes = { sm: 'h-7 w-7 text-xs', md: 'h-9 w-9 text-sm', lg: 'h-11 w-11 text-base' };

export default function Avatar({ username, size = 'md', isOnline }: AvatarProps) {
  const initials = username.slice(0, 2).toUpperCase();
  // Deterministic color from username
  const colors = ['bg-violet-600', 'bg-blue-600', 'bg-emerald-600', 'bg-rose-600', 'bg-amber-600', 'bg-cyan-600'];
  const color = colors[(username.charCodeAt(0) || 65) % colors.length];

  return (
    <div className="relative inline-flex shrink-0">
      <div className={`${sizes[size]} ${color} flex items-center justify-center rounded-full font-semibold text-white`}>
        {initials}
      </div>
      {isOnline !== undefined && (
        <span
          className={`absolute bottom-0 right-0 block rounded-full ring-2 ring-gray-950 ${
            isOnline ? 'bg-emerald-500' : 'bg-gray-500'
          } ${size === 'sm' ? 'h-2 w-2' : 'h-2.5 w-2.5'}`}
        />
      )}
    </div>
  );
}
