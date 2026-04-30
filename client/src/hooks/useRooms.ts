import { useState, useEffect } from 'react';
import api from '@/lib/api';
import { Room } from '@/lib/types';

export function useRooms() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchRooms = async () => {
    try {
      const { data } = await api.get('/rooms');
      setRooms(data.rooms);
    } catch {
      setError('Failed to load rooms');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchRooms(); }, []);

  const createRoom = async (name: string, description: string) => {
    const { data } = await api.post('/rooms', { name, description });
    setRooms((prev) => [data.room, ...prev]);
    return data.room as Room;
  };

  const joinRoom = async (roomId: string) => {
    const { data } = await api.post(`/rooms/${roomId}/join`);
    setRooms((prev) => prev.map((r) => (r._id === roomId ? data.room : r)));
    return data.room as Room;
  };

  return { rooms, loading, error, createRoom, joinRoom, refetch: fetchRooms };
}
