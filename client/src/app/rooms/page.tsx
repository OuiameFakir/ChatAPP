export default function RoomsIndexPage() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center text-center px-4">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gray-800 text-3xl">
        💬
      </div>
      <h2 className="text-xl font-semibold text-white">Pick a room to start chatting</h2>
      <p className="mt-2 max-w-xs text-sm text-gray-500">
        Select a room from the sidebar, or create a new one with the <strong className="text-gray-400">+</strong> button.
      </p>
    </div>
  );
}
