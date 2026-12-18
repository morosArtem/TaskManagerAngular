import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../shared/database.service';

export interface Task {
  id: number;
  title: string;
  description: string;
  status: 'todo' | 'in_progress' | 'done';
  priority: 'low' | 'medium' | 'high';
  createdBy: number;
  createdAt: string;
  dueDate: string;
  completedAt?: string;
}

@Injectable()
export class TasksService {
  constructor(private db: DatabaseService) {}

  findAll(): Task[] {
    return this.db.getAll<Task>('tasks');
  }

  findOne(id: number): Task | undefined {
    return this.db.findById<Task>('tasks', id);
  }

  create(task: Omit<Task, 'id'>): Task {
    return this.db.create<Task>('tasks', task);
  }

  update(id: number, patch: Partial<Task>): Task | undefined {
    return this.db.update<Task>('tasks', id, patch);
  }

  remove(id: number): boolean {
    return this.db.remove('tasks', id);
  }
}
