export type Role = 'admin' | 'user';

export type TaskStatus = 'todo' | 'in_progress' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high';

export interface User {
  id: number;
  email: string;
  password: string;
  name: string;
  role: Role;
  bio?: string;
  avatarUrl?: string;
  status?: string;
  occupation?: string;
  location?: string;
  website?: string;
  telegram?: string;
  github?: string;
  birthday?: string;
  createdAt?: string;
}

export interface Task {
  id: number;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeId: number;
  createdBy: number;
  createdAt: string;
  dueDate: string;
  completedAt?: string;
}

export type FriendshipStatus = 'pending' | 'accepted';

export interface Friendship {
  id: number;
  requesterId: number;
  addresseeId: number;
  status: FriendshipStatus;
  createdAt: string;
}

export interface Message {
  type: 'danger' | 'success' | 'info';
  text: string;
}

export interface Achievement {
  id: string;
  icon: string;
  title: string;
  description: string;
  unlocked: boolean;
}
