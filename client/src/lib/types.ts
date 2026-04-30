export interface User {
  _id: string;
  username: string;
  email: string;
  avatar: string;
  isOnline: boolean;
  lastSeen: string;
  createdAt: string;
}

export interface Room {
  _id: string;
  name: string;
  description: string;
  createdBy: User;
  members: User[];
  isPrivate: boolean;
  createdAt: string;
}

export interface Message {
  _id: string;
  content: string;
  sender: User;
  room: string;
  type: 'text' | 'system';
  createdAt: string;
}
