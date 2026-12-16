import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import {
  UserService,
  TaskService,
  FriendsService,
  AuthService,
  Role,
  TaskStatusPipe,
  User
} from '../../shared';

@Component({
  selector: 'app-admin',
  imports: [FormsModule, DatePipe, TaskStatusPipe, RouterLink],
  templateUrl: './admin.html',
  styleUrl: './admin.css'
})
export class Admin implements OnInit {
  userService = inject(UserService);
  taskService = inject(TaskService);
  friendsService = inject(FriendsService);
  auth = inject(AuthService);

  showJson = signal(false);
  showAllTasks = signal(true);
  hideSensitive = signal(false);

  private userMap = computed(() => {
    const map = new Map<number, User>();
    for (const u of this.userService.users()) {
      map.set(u.id, u);
    }
    return map;
  });

  assigneeStats = computed(() => {
    const users = this.userService.users();
    const counts = new Map<number, number>();

    for (const t of this.taskService.tasks()) {
      const id = t.assigneeId ?? 0;
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }

    return users
      .map(u => ({
        id: u.id,
        name: u.name,
        email: u.email,
        count: counts.get(u.id) ?? 0
      }))
      .sort((a, b) => b.count - a.count);
  });

  visibleTasks = computed(() => {
    const all = [...this.taskService.tasks()].sort((a, b) =>
      (b.createdAt || '').localeCompare(a.createdAt || '')
    );
    return this.showAllTasks() ? all : all.slice(0, 5);
  });

  dbJson = computed(() =>
    JSON.stringify(
      {
        users: this.userService.users(),
        tasks: this.taskService.tasks(),
        friendships: this.friendsService.friendships()
      },
      null,
      2
    )
  );

  ngOnInit(): void {
    this.userService.loadUsers();
    this.taskService.loadTasks();
    this.friendsService.loadFriendships();
  }

  userName(id: number): string {
    return this.userMap().get(id)?.name ?? 'Неизвестный';
  }

  async changeRole(id: number, role: Role): Promise<void> {
    await this.userService.updateRole(id, role);
  }

  async removeUser(u: User): Promise<void> {
    if (this.auth.currentUser()?.id === u.id) {
      return;
    }
    if (!confirm(`Удалить пользователя «${u.name}» (${u.email})?`)) {
      return;
    }
    await this.userService.deleteUser(u.id);
  }

  toggleJson(): void {
    this.showJson.update(v => !v);
  }

  toggleShowAll(): void {
    this.showAllTasks.update(v => !v);
  }

  toggleSensitive(): void {
    this.hideSensitive.update(v => !v);
  }

  retry(): void {
    this.userService.loadUsers();
    this.taskService.loadTasks();
    this.friendsService.loadFriendships();
  }
}
