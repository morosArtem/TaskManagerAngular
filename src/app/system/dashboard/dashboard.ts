import { Component, OnInit, inject, computed } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import {
  AuthService,
  TaskService,
  FriendsService,
  UserService,
  TaskStatusPipe,
  Task
} from '../../shared';

@Component({
  selector: 'app-dashboard',
  imports: [DatePipe, RouterLink, TaskStatusPipe],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css'
})
export class Dashboard implements OnInit {
  auth = inject(AuthService);
  taskService = inject(TaskService);
  friendsService = inject(FriendsService);
  userService = inject(UserService);

  /** Задачи, созданные текущим пользователем */
  myTasks = computed<Task[]>(() => {
    const me = this.auth.currentUser();
    if (!me) return [];
    return this.taskService.tasks().filter(t => t.createdBy === me.id);
  });

  myStats = computed(() => {
    const list = this.myTasks();
    const today = new Date().toISOString().slice(0, 10);

    const total = list.length;
    const todo = list.filter(t => t.status === 'todo').length;
    const inProgress = list.filter(t => t.status === 'in_progress').length;
    const done = list.filter(t => t.status === 'done').length;
    const high = list.filter(t => t.priority === 'high' && t.status !== 'done').length;
    const overdue = list.filter(
      t => t.status !== 'done' && !!t.dueDate && t.dueDate < today
    ).length;

    const completionRate = total ? Math.round((done / total) * 100) : 0;

    return { total, todo, inProgress, done, high, overdue, completionRate };
  });

  /** Ближайшие незавершённые задачи с дедлайном */
  upcoming = computed<Task[]>(() => {
    return this.myTasks()
      .filter(t => t.status !== 'done' && !!t.dueDate)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .slice(0, 5);
  });

  /** Прогресс друзей по их задачам */
  friendProgress = computed(() => {
    const friends = this.friendsService.friends();
    const allTasks = this.taskService.tasks();

    return friends
      .map(f => {
        const tasks = allTasks.filter(t => t.createdBy === f.user.id);
        const total = tasks.length;
        const done = tasks.filter(t => t.status === 'done').length;
        const inProgress = tasks.filter(t => t.status === 'in_progress').length;
        const rate = total ? Math.round((done / total) * 100) : 0;

        return {
          friendshipId: f.friendshipId,
          user: f.user,
          total,
          done,
          inProgress,
          rate
        };
      })
      .sort((a, b) => b.done - a.done || b.rate - a.rate);
  });

  incomingCount = computed(() => this.friendsService.incomingRequests().length);

  ngOnInit(): void {
    this.taskService.loadTasks();
    if (!this.userService.users().length) {
      this.userService.loadUsers();
    }
    if (!this.friendsService.friendships().length) {
      this.friendsService.loadFriendships();
    }
  }

  priorityLabel(p: Task['priority']): string {
    return p === 'high' ? 'Высокий' : p === 'medium' ? 'Средний' : 'Низкий';
  }
}
