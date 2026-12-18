import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  FriendsService,
  AuthService,
  UserService,
  TaskService,
  buildAchievements,
  User
} from '../../shared';

@Component({
  selector: 'app-friends',
  imports: [FormsModule, RouterLink],
  templateUrl: './friends.html',
  styleUrl: './friends.css'
})
export class Friends implements OnInit {
  friendsService = inject(FriendsService);
  auth = inject(AuthService);
  userService = inject(UserService);
  taskService = inject(TaskService);

  email = signal('');
  notice = signal<{ type: 'success' | 'danger'; text: string } | null>(null);

  otherUsers = computed<User[]>(() => {
    const me = this.auth.currentUser();
    if (!me) return [];

    const related = new Set<number>();
    for (const f of this.friendsService.friendships()) {
      if (f.requesterId === me.id) related.add(f.addresseeId);
      else if (f.addresseeId === me.id) related.add(f.requesterId);
    }

    return this.userService
      .users()
      .filter(u => u.id !== me.id && !related.has(u.id));
  });

  /** Количество открытых достижений у каждого друга */
  friendAchievements = computed(() => {
    const map = new Map<number, number>();
    const allTasks = this.taskService.tasks();
    const allFriendships = this.friendsService.friendships();

    for (const f of this.friendsService.friends()) {
      const tasks = allTasks.filter(t => t.createdBy === f.user.id);
      const friendCount = allFriendships.filter(
        x =>
          x.status === 'accepted' &&
          (x.requesterId === f.user.id || x.addresseeId === f.user.id)
      ).length;
      const unlocked = buildAchievements(tasks, friendCount, f.user).filter(
        a => a.unlocked
      ).length;
      map.set(f.user.id, unlocked);
    }
    return map;
  });

  async ngOnInit(): Promise<void> {
    if (!this.userService.users().length) await this.userService.loadUsers();
    if (!this.friendsService.friendships().length)
      await this.friendsService.loadFriendships();
    if (!this.taskService.tasks().length) await this.taskService.loadTasks();
  }

  private notify(text: string, type: 'success' | 'danger' = 'danger'): void {
    this.notice.set({ type, text });
    window.setTimeout(() => {
      this.notice.update(n => (n ? { ...n, text: '' } : n));
    }, 4000);
  }

  async submit(form: NgForm): Promise<void> {
    if (form.invalid) return;

    const me = this.auth.currentUser();
    if (!me) return;

    const value = this.email().trim().toLowerCase();
    const target = this.userService
      .users()
      .find(u => u.email.toLowerCase() === value);

    if (!target) {
      this.notify('Пользователь с таким email не найден');
      return;
    }

    if (target.id === me.id) {
      this.notify('Нельзя добавить себя в друзья');
      return;
    }

    const exists = this.friendsService.friendships().some(f =>
      (f.requesterId === me.id && f.addresseeId === target.id) ||
      (f.requesterId === target.id && f.addresseeId === me.id)
    );

    if (exists) {
      this.notify('Заявка уже отправлена или пользователи уже друзья');
      return;
    }

    const ok = await this.friendsService.sendFriendRequest(target.id);
    if (ok) {
      this.notify(`Заявка отправлена пользователю ${target.name}`, 'success');
      form.resetForm();
      this.email.set('');
    } else {
      this.notify('Не удалось отправить заявку');
    }
  }

  async addUser(user: User): Promise<void> {
    const ok = await this.friendsService.sendFriendRequest(user.id);
    if (ok) this.notify(`Заявка отправлена пользователю ${user.name}`, 'success');
    else this.notify('Не удалось отправить заявку');
  }

  async accept(friendshipId: number): Promise<void> {
    const ok = await this.friendsService.acceptRequest(friendshipId);
    if (ok) this.notify('Заявка принята', 'success');
  }

  async decline(friendshipId: number): Promise<void> {
    await this.friendsService.removeFriendship(friendshipId);
  }

  async cancelOutgoing(friendshipId: number): Promise<void> {
    await this.friendsService.removeFriendship(friendshipId);
  }

  async unfriend(friendshipId: number): Promise<void> {
    await this.friendsService.removeFriendship(friendshipId);
  }
}
