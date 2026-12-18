import { Component, OnInit, inject, computed } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import {
  AuthService,
  TaskService,
  FriendsService,
  UserService,
  buildAchievements,
  User
} from '../../shared';

interface FeedItem {
  id: string;
  icon: string;
  text: string;
  date: string;
  kind: 'friendship' | 'progress' | 'milestone';
  friend?: User;
}

interface FriendRating {
  user: User;
  done: number;
  total: number;
  rate: number;
  weekDone: number;
  achievements: number;
  medal: string;
}

@Component({
  selector: 'app-feed',
  imports: [DatePipe, RouterLink],
  templateUrl: './feed.html',
  styleUrl: './feed.css'
})
export class Feed implements OnInit {
  auth = inject(AuthService);
  taskService = inject(TaskService);
  friendsService = inject(FriendsService);
  userService = inject(UserService);

  private weekAgoMs = () => Date.now() - 7 * 24 * 3600 * 1000;

  myStats = computed(() => {
    const me = this.auth.currentUser();
    if (!me) return { done: 0, total: 0, rate: 0 };
    const tasks = this.taskService.tasks().filter(t => t.createdBy === me.id);
    const done = tasks.filter(t => t.status === 'done').length;
    const total = tasks.length;
    const rate = total ? Math.round((done / total) * 100) : 0;
    return { done, total, rate };
  });

  friendRatings = computed<FriendRating[]>(() => {
    const friends = this.friendsService.friends();
    const allTasks = this.taskService.tasks();
    const allFriendships = this.friendsService.friendships();
    const weekAgo = this.weekAgoMs();

    const list: FriendRating[] = friends.map(f => {
      const tasks = allTasks.filter(t => t.createdBy === f.user.id);
      const total = tasks.length;
      const done = tasks.filter(t => t.status === 'done').length;
      const rate = total ? Math.round((done / total) * 100) : 0;

      const weekDone = tasks.filter(
        t =>
          t.status === 'done' &&
          !!t.completedAt &&
          new Date(t.completedAt).getTime() >= weekAgo
      ).length;

      const friendCount = allFriendships.filter(
        x =>
          x.status === 'accepted' &&
          (x.requesterId === f.user.id || x.addresseeId === f.user.id)
      ).length;

      const achievements = buildAchievements(tasks, friendCount, f.user).filter(
        a => a.unlocked
      ).length;

      return { user: f.user, done, total, rate, weekDone, achievements, medal: '' };
    });

    list.sort((a, b) => b.done - a.done || b.achievements - a.achievements);
    const medals = ['🥇', '🥈', '🥉'];
    list.forEach((item, idx) => {
      if (idx < 3 && item.done > 0) item.medal = medals[idx];
    });

    return list;
  });

  friendsAvgDone = computed(() => {
    const r = this.friendRatings();
    if (!r.length) return 0;
    return Math.round(r.reduce((s, x) => s + x.done, 0) / r.length);
  });

  feedItems = computed<FeedItem[]>(() => {
    const me = this.auth.currentUser();
    if (!me) return [];

    const friends = this.friendsService.friends();
    const allTasks = this.taskService.tasks();
    const allFriendships = this.friendsService.friendships();
    const weekAgo = this.weekAgoMs();

    const items: FeedItem[] = [];

    // события «стали друзьями»
    for (const f of allFriendships) {
      if (f.status !== 'accepted') continue;
      const otherId =
        f.requesterId === me.id
          ? f.addresseeId
          : f.addresseeId === me.id
            ? f.requesterId
            : null;
      if (otherId === null) continue;
      const friend = friends.find(x => x.user.id === otherId)?.user;
      if (!friend) continue;

      items.push({
        id: `friend-${f.id}`,
        icon: '🤝',
        text: `Вы стали друзьями с ${friend.name}`,
        date: f.createdAt,
        kind: 'friendship',
        friend
      });
    }

    // прогресс и вехи друзей
    for (const f of friends) {
      const tasks = allTasks.filter(t => t.createdBy === f.user.id);
      const doneTotal = tasks.filter(t => t.status === 'done').length;
      const doneWeek = tasks.filter(
        t =>
          t.status === 'done' &&
          !!t.completedAt &&
          new Date(t.completedAt).getTime() >= weekAgo
      ).length;
      const highDone = tasks.some(t => t.status === 'done' && t.priority === 'high');

      const latestDone = tasks
        .filter(t => !!t.completedAt)
        .sort((a, b) => (b.completedAt || '').localeCompare(a.completedAt || ''))[0];

      if (doneWeek > 0) {
        items.push({
          id: `week-${f.user.id}`,
          icon: '🔥',
          text: `${f.user.name} выполнил(а) ${doneWeek} задач за неделю`,
          date: latestDone?.completedAt || new Date().toISOString(),
          kind: 'progress',
          friend: f.user
        });
      } else if (doneTotal > 0) {
        items.push({
          id: `total-${f.user.id}`,
          icon: '✅',
          text: `${f.user.name}: выполнено ${doneTotal} задач всего`,
          date: latestDone?.completedAt || new Date().toISOString(),
          kind: 'progress',
          friend: f.user
        });
      }

      if (highDone) {
        items.push({
          id: `high-${f.user.id}`,
          icon: '⚡',
          text: `${f.user.name} закрыл(а) задачу высокого приоритета`,
          date: latestDone?.completedAt || new Date().toISOString(),
          kind: 'milestone',
          friend: f.user
        });
      }
    }

    return items
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
      .slice(0, 30);
  });

  async ngOnInit(): Promise<void> {
    if (!this.userService.users().length) await this.userService.loadUsers();
    if (!this.friendsService.friendships().length)
      await this.friendsService.loadFriendships();
    if (!this.taskService.tasks().length) await this.taskService.loadTasks();
  }
}
