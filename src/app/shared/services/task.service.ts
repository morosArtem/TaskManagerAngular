import { Injectable, inject, signal, computed } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { HttpService } from './http.service';
import { AuthService } from './auth.service';
import { Task, TaskPriority, TaskStatus } from '../interfaces/models';

@Injectable({ providedIn: 'root' })
export class TaskService {
  private http = inject(HttpService);
  private auth = inject(AuthService);

  private _tasks = signal<Task[]>([]);
  readonly tasks = this._tasks.asReadonly();

  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  readonly search = signal('');
  readonly statusFilter = signal<'all' | TaskStatus>('all');
  readonly priorityFilter = signal<'all' | TaskPriority>('all');

  /** Задачи текущего пользователя (только свои, независимо от роли) */
  readonly visibleTasks = computed(() => {
    const user = this.auth.currentUser();
    if (!user) return [];
    return this._tasks().filter(t => t.createdBy === user.id);
  });

  readonly filteredTasks = computed(() => {
    const q = this.search().trim().toLowerCase();
    const status = this.statusFilter();
    const priority = this.priorityFilter();

    return this.visibleTasks().filter(t => {
      const matchQ =
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q);
      const matchStatus = status === 'all' || t.status === status;
      const matchPriority = priority === 'all' || t.priority === priority;
      return matchQ && matchStatus && matchPriority;
    });
  });

  readonly stats = computed(() => {
    const list = this.visibleTasks();
    return {
      total: list.length,
      todo: list.filter(t => t.status === 'todo').length,
      inProgress: list.filter(t => t.status === 'in_progress').length,
      done: list.filter(t => t.status === 'done').length,
      high: list.filter(t => t.priority === 'high' && t.status !== 'done').length
    };
  });

  readonly activeHighPriority = computed(() =>
    this.visibleTasks().filter(t => t.priority === 'high' && t.status !== 'done')
  );

  /** Общая статистика по всем задачам — для админки */
  readonly fullStats = computed(() => {
    const list = this._tasks();
    const today = new Date().toISOString().slice(0, 10);

    const total = list.length;
    const todo = list.filter(t => t.status === 'todo').length;
    const inProgress = list.filter(t => t.status === 'in_progress').length;
    const done = list.filter(t => t.status === 'done').length;

    const low = list.filter(t => t.priority === 'low').length;
    const medium = list.filter(t => t.priority === 'medium').length;
    const high = list.filter(t => t.priority === 'high').length;

    const active = list.filter(t => t.status !== 'done').length;
    const overdue = list.filter(
      t => t.status !== 'done' && !!t.dueDate && t.dueDate < today
    ).length;

    const completionRate = total ? Math.round((done / total) * 100) : 0;

    const byAssigneeMap = new Map<number, number>();
    for (const t of list) {
      const id = t.assigneeId ?? 0;
      byAssigneeMap.set(id, (byAssigneeMap.get(id) ?? 0) + 1);
    }
    const byAssignee = Array.from(byAssigneeMap.entries())
      .map(([assigneeId, count]) => ({ assigneeId, count }))
      .sort((a, b) => b.count - a.count);

    const latest = [...list]
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
      .slice(0, 5);

    return {
      total,
      todo,
      inProgress,
      done,
      low,
      medium,
      high,
      active,
      overdue,
      completionRate,
      byAssignee,
      latest
    };
  });

  private handleError(err: unknown, fallback: string): void {
    console.error(err);
    this.error.set(fallback);
  }

  async loadTasks(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const data = await firstValueFrom(this.http.get<Task[]>('/tasks'));
      this._tasks.set(data);
    } catch (err) {
      this.handleError(err, 'Не удалось загрузить задачи. Сервер недоступен.');
    } finally {
      this.loading.set(false);
    }
  }

  async createTask(task: Omit<Task, 'id'>): Promise<boolean> {
    this.error.set(null);
    try {
      const created = await firstValueFrom(this.http.post<Task>('/tasks', task));
      this._tasks.update(list => [...list, created]);
      return true;
    } catch (err) {
      this.handleError(err, 'Ошибка при создании задачи. Сервер недоступен.');
      return false;
    }
  }

  async updateTask(id: number, patch: Partial<Task>): Promise<boolean> {
    this.error.set(null);
    const current = this._tasks().find(t => t.id === id);
    if (!current) {
      this.error.set('Задача не найдена');
      return false;
    }

    const finalPatch: Partial<Task> = { ...patch };

    // фиксируем момент выполнения / сбрасываем при возврате из done
    if (patch.status !== undefined) {
      if (patch.status === 'done' && current.status !== 'done') {
        finalPatch.completedAt = new Date().toISOString();
      } else if (patch.status !== 'done') {
        finalPatch.completedAt = '';
      }
    }

    try {
      const updated = await firstValueFrom(
          this.http.put<Task>(`/tasks/${id}`, { ...current, ...finalPatch })
      );
      this._tasks.update(list => list.map(t => (t.id === id ? updated : t)));
      return true;
    } catch (err) {
      this.handleError(err, 'Ошибка при сохранении задачи. Сервер недоступен.');
      return false;
    }
  }

  async deleteTask(id: number): Promise<boolean> {
    this.error.set(null);
    try {
      await firstValueFrom(this.http.delete<void>(`/tasks/${id}`));
      this._tasks.update(list => list.filter(t => t.id !== id));
      return true;
    } catch (err) {
      this.handleError(err, 'Ошибка при удалении задачи. Сервер недоступен.');
      return false;
    }
  }
}
