import { Injectable, inject, signal, computed } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { HttpService } from './http.service';
import { AuthService } from './auth.service';
import { UserService } from './user.service';
import { Friendship, User } from '../interfaces/models';

export interface FriendView {
  friendshipId: number;
  user: User;
}

@Injectable({ providedIn: 'root' })
export class FriendsService {
  private http = inject(HttpService);
  private auth = inject(AuthService);
  private userService = inject(UserService);

  private _friendships = signal<Friendship[]>([]);
  readonly friendships = this._friendships.asReadonly();

  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  private usersById = computed(() => {
    const map = new Map<number, User>();
    for (const u of this.userService.users()) {
      map.set(u.id, u);
    }
    return map;
  });

  /** Подтверждённые друзья текущего пользователя */
  readonly friends = computed<FriendView[]>(() => {
    const me = this.auth.currentUser();
    if (!me) return [];

    const users = this.usersById();
    const result: FriendView[] = [];

    for (const f of this._friendships()) {
      if (f.status !== 'accepted') continue;

      let otherId: number | null = null;
      if (f.requesterId === me.id) otherId = f.addresseeId;
      else if (f.addresseeId === me.id) otherId = f.requesterId;

      if (otherId !== null) {
        const user = users.get(otherId);
        if (user) result.push({ friendshipId: f.id, user });
      }
    }

    return result;
  });

  /** ID всех друзей текущего пользователя */
  readonly friendIds = computed(() => {
    const ids = new Set<number>();
    for (const f of this.friends()) {
      ids.add(f.user.id);
    }
    return ids;
  });

  /** Является ли пользователь другом текущего пользователя */
  isFriend(userId: number): boolean {
    return this.friendIds().has(userId);
  }

  /** Входящие заявки (ждут решения текущего пользователя) */
  readonly incomingRequests = computed<FriendView[]>(() => {
    const me = this.auth.currentUser();
    if (!me) return [];

    const users = this.usersById();
    return this._friendships()
      .filter(f => f.status === 'pending' && f.addresseeId === me.id)
      .map(f => {
        const user = users.get(f.requesterId);
        return user ? { friendshipId: f.id, user } : null;
      })
      .filter((x): x is FriendView => x !== null);
  });

  /** Исходящие заявки (отправлены текущим пользователем) */
  readonly outgoingRequests = computed<FriendView[]>(() => {
    const me = this.auth.currentUser();
    if (!me) return [];

    const users = this.usersById();
    return this._friendships()
      .filter(f => f.status === 'pending' && f.requesterId === me.id)
      .map(f => {
        const user = users.get(f.addresseeId);
        return user ? { friendshipId: f.id, user } : null;
      })
      .filter((x): x is FriendView => x !== null);
  });

  readonly globalStats = computed(() => {
    const list = this._friendships();
    return {
      total: list.length,
      accepted: list.filter(f => f.status === 'accepted').length,
      pending: list.filter(f => f.status === 'pending').length
    };
  });

  async loadFriendships(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const data = await firstValueFrom(this.http.get<Friendship[]>('/friendships'));
      this._friendships.set(data);
    } catch (err) {
      console.error(err);
      this.error.set('Не удалось загрузить список друзей. Сервер недоступен.');
    } finally {
      this.loading.set(false);
    }
  }

  async sendFriendRequest(addresseeId: number): Promise<boolean> {
    const me = this.auth.currentUser();
    if (!me) return false;

    this.error.set(null);
    try {
      const created = await firstValueFrom(
        this.http.post<Friendship>('/friendships', {
          requesterId: me.id,
          addresseeId
        })
      );
      this._friendships.update(list => [...list, created]);
      return true;
    } catch (err) {
      console.error(err);
      this.error.set('Не удалось отправить заявку. Возможно, она уже существует.');
      return false;
    }
  }

  async acceptRequest(id: number): Promise<boolean> {
    this.error.set(null);
    try {
      const updated = await firstValueFrom(
        this.http.put<Friendship>(`/friendships/${id}`, { status: 'accepted' })
      );
      this._friendships.update(list => list.map(f => (f.id === id ? updated : f)));
      return true;
    } catch (err) {
      console.error(err);
      this.error.set('Не удалось принять заявку.');
      return false;
    }
  }

  async removeFriendship(id: number): Promise<boolean> {
    this.error.set(null);
    try {
      await firstValueFrom(this.http.delete<void>(`/friendships/${id}`));
      this._friendships.update(list => list.filter(f => f.id !== id));
      return true;
    } catch (err) {
      console.error(err);
      this.error.set('Не удалось удалить заявку или друга.');
      return false;
    }
  }
}
