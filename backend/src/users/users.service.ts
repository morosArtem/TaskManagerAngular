import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../shared/database.service';

export interface User {
  id: number;
  email: string;
  password: string;
  name: string;
  role: 'admin' | 'user';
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

@Injectable()
export class UsersService {
  constructor(private db: DatabaseService) {}

  findAll(email?: string): User[] {
    const users = this.db.getAll<User>('users');
    if (!email) return users;
    return users.filter(u => u.email.toLowerCase() === email.toLowerCase());
  }

  findOne(id: number): User | undefined {
    return this.db.findById<User>('users', id);
  }

  findByEmailAndPassword(email: string, password: string): User | undefined {
    if (!email || !password) return undefined;
    return this.db
      .getAll<User>('users')
      .find(
        u =>
          u.email.toLowerCase() === email.toLowerCase() &&
          u.password === password
      );
  }

  create(user: Omit<User, 'id'>): User {
    return this.db.create<User>('users', {
      ...user,
      createdAt: user.createdAt ?? new Date().toISOString()
    });
  }

  update(id: number, patch: Partial<User>): User | undefined {
    return this.db.update<User>('users', id, patch);
  }

  remove(id: number): boolean {
    return this.db.remove('users', id);
  }
}
