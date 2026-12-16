import { Injectable, inject, signal, computed } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { HttpService } from './http.service';
import { User, Role } from '../interfaces/models';

export interface LoginResponse {
  success: boolean;
  user?: User;
  message?: string;
}

@Injectable({ providedIn: 'root' })
export class UserService {
  private http = inject(HttpService);

  private _users = signal<User[]>([]);
  readonly users = this._users.asReadonly();

  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  readonly stats = computed(() => {
    const list = this._users();
    return {
      total: list.length,
      admins: list.filter(u => u.role === 'admin').length,
      users: list.filter(u => u.role === 'user').length
    };
  });

  async login(email: string, password: string): Promise<LoginResponse> {
    return firstValueFrom(
      this.http.post<LoginResponse>('/users/login', { email, password })
    );
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const users = await firstValueFrom(
      this.http.get<User[]>(`/users?email=${encodeURIComponent(email)}`)
    );
    return users.length > 0 ? users[0] : undefined;
  }

  async getUserById(id: number): Promise<User | undefined> {
    try {
      return await firstValueFrom(this.http.get<User>(`/users/${id}`));
    } catch {
      return undefined;
    }
  }

  async createNewUser(user: Omit<User, 'id'>): Promise<User> {
    return firstValueFrom(this.http.post<User>('/users', user));
  }

  async loadUsers(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const data = await firstValueFrom(this.http.get<User[]>('/users'));
      this._users.set(data);
    } catch (err) {
      console.error(err);
      this.error.set('Не удалось загрузить пользователей. Сервер недоступен.');
    } finally {
      this.loading.set(false);
    }
  }

  async updateUser(id: number, patch: Partial<User>): Promise<User | null> {
    this.error.set(null);
    const current = this._users().find(u => u.id === id);
    if (!current) {
      this.error.set('Пользователь не найден');
      return null;
    }

    try {
      const updated = await firstValueFrom(
        this.http.put<User>(`/users/${id}`, { ...current, ...patch })
      );
      this._users.update(list => list.map(u => (u.id === id ? updated : u)));
      return updated;
    } catch (err) {
      console.error(err);
      this.error.set('Ошибка при сохранении профиля. Сервер недоступен.');
      return null;
    }
  }

  async updateRole(id: number, role: Role): Promise<boolean> {
    const user = this._users().find(u => u.id === id);
    if (!user) return false;

    this.error.set(null);
    try {
      const updated = await firstValueFrom(
        this.http.put<User>(`/users/${id}`, { ...user, role })
      );
      this._users.update(list => list.map(u => (u.id === id ? updated : u)));
      return true;
    } catch (err) {
      console.error(err);
      this.error.set('Ошибка при изменении роли. Сервер недоступен.');
      return false;
    }
  }

  async deleteUser(id: number): Promise<boolean> {
    this.error.set(null);
    try {
      await firstValueFrom(this.http.delete<void>(`/users/${id}`));
      this._users.update(list => list.filter(u => u.id !== id));
      return true;
    } catch (err) {
      console.error(err);
      this.error.set('Ошибка при удалении пользователя. Сервер недоступен.');
      return false;
    }
  }
}
