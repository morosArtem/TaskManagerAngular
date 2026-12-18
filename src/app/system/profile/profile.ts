import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  UserService,
  AuthService,
  FriendsService,
  TaskService,
  User,
  buildAchievements
} from '../../shared';

@Component({
  selector: 'app-profile',
  imports: [FormsModule, RouterLink, DatePipe],
  templateUrl: './profile.html',
  styleUrl: './profile.css'
})
export class Profile implements OnInit {
  private route = inject(ActivatedRoute);
  userService = inject(UserService);
  auth = inject(AuthService);
  friendsService = inject(FriendsService);
  taskService = inject(TaskService);

  userId = signal<number | null>(null);

  /** Показывать ли форму редактирования (только свой профиль) */
  readonly showEdit = signal(false);

  name = signal('');
  email = signal('');
  bio = signal('');
  avatarUrl = signal('');
  status = signal('');
  occupation = signal('');
  location = signal('');
  website = signal('');
  telegram = signal('');
  github = signal('');
  birthday = signal('');
  newPassword = signal('');
  confirmPassword = signal('');

  avatarError = signal(false);
  notice = signal<{ type: 'success' | 'danger'; text: string } | null>(null);

  isOwnProfile = computed(() => {
    const id = this.userId();
    const me = this.auth.currentUser();
    return id === null || (me !== null && id === me.id);
  });

  profileUser = computed<User | null>(() => {
    const id = this.userId();
    const me = this.auth.currentUser();
    if (id === null) return me;
    return this.userService.users().find(u => u.id === id) ?? null;
  });

  friendsCount = computed(() => {
    const target = this.profileUser();
    if (!target) return 0;
    return this.friendsService
        .friendships()
        .filter(
            f =>
                f.status === 'accepted' &&
                (f.requesterId === target.id || f.addresseeId === target.id)
        ).length;
  });

  canSeeEmail = computed(() => {
    const me = this.auth.currentUser();
    const target = this.profileUser();
    if (!me || !target) return false;
    if (me.id === target.id) return true;
    if (me.role === 'admin') return true;
    return this.friendsService.isFriend(target.id);
  });

  relation = computed(() => {
    const target = this.profileUser();
    if (!target) return null;
    return this.friendsService.relationMap().get(target.id) ?? null;
  });

  profileStats = computed(() => {
    const target = this.profileUser();
    if (!target) return null;
    const list = this.taskService.tasks().filter(t => t.createdBy === target.id);
    const today = new Date().toISOString().slice(0, 10);
    const total = list.length;
    const done = list.filter(t => t.status === 'done').length;
    const inProgress = list.filter(t => t.status === 'in_progress').length;
    const todo = list.filter(t => t.status === 'todo').length;
    const overdue = list.filter(
        t => t.status !== 'done' && !!t.dueDate && t.dueDate < today
    ).length;
    const rate = total ? Math.round((done / total) * 100) : 0;
    return { total, done, inProgress, todo, overdue, rate };
  });

  achievements = computed(() => {
    const target = this.profileUser();
    if (!target) return [];
    const tasks = this.taskService.tasks().filter(t => t.createdBy === target.id);
    return buildAchievements(tasks, this.friendsCount(), target);
  });

  unlockedAchievements = computed(
      () => this.achievements().filter(a => a.unlocked).length
  );

  async ngOnInit(): Promise<void> {
    if (!this.userService.users().length) await this.userService.loadUsers();
    if (!this.friendsService.friendships().length)
      await this.friendsService.loadFriendships();
    if (!this.taskService.tasks().length) await this.taskService.loadTasks();

    this.route.paramMap.subscribe(params => {
      const idParam = params.get('id');
      const id = idParam ? Number(idParam) : null;
      this.userId.set(id !== null && !isNaN(id) ? id : null);
      this.avatarError.set(false);
      this.showEdit.set(false);

      if (this.isOwnProfile()) {
        const me = this.auth.currentUser();
        if (me) this.fillForm(me);
      }
    });
  }

  private fillForm(user: User): void {
    this.name.set(user.name);
    this.email.set(user.email);
    this.bio.set(user.bio ?? '');
    this.avatarUrl.set(user.avatarUrl ?? '');
    this.status.set(user.status ?? '');
    this.occupation.set(user.occupation ?? '');
    this.location.set(user.location ?? '');
    this.website.set(user.website ?? '');
    this.telegram.set(user.telegram ?? '');
    this.github.set(user.github ?? '');
    this.birthday.set(user.birthday ?? '');
    this.newPassword.set('');
    this.confirmPassword.set('');
    this.avatarError.set(false);
  }

  private notify(text: string, type: 'success' | 'danger' = 'danger'): void {
    this.notice.set({ type, text });
    window.setTimeout(() => {
      this.notice.update(n => (n ? { ...n, text: '' } : n));
    }, 4000);
  }

  async save(form: NgForm): Promise<void> {
    if (form.invalid || !this.isOwnProfile()) return;

    const me = this.auth.currentUser();
    if (!me) return;

    const existing = await this.userService.getUserByEmail(this.email().trim());
    if (existing && existing.id !== me.id) {
      this.notify('Этот email уже используется другим пользователем');
      return;
    }

    let url = this.avatarUrl().trim();
    if (url && !/^https?:\/\//i.test(url)) url = 'https://' + url;

    const patch: Partial<User> = {
      name: this.name().trim(),
      email: this.email().trim(),
      bio: this.bio().trim(),
      avatarUrl: url,
      status: this.status().trim(),
      occupation: this.occupation().trim(),
      location: this.location().trim(),
      website: this.website().trim(),
      telegram: this.telegram().trim(),
      github: this.github().trim(),
      birthday: this.birthday()
    };

    const pwd = this.newPassword();
    const confirm = this.confirmPassword();
    if (pwd) {
      if (pwd.length < 6) {
        this.notify('Пароль должен быть не менее 6 символов');
        return;
      }
      if (pwd !== confirm) {
        this.notify('Пароли не совпадают');
        return;
      }
      patch.password = pwd;
    }

    const updated = await this.userService.updateUser(me.id, patch);
    if (updated) {
      this.auth.updateCurrentUser(updated);
      this.fillForm(updated);
      this.notify('Профиль сохранён', 'success');
    } else {
      this.notify('Не удалось сохранить профиль');
    }
  }

  onAvatarError(): void {
    this.avatarError.set(true);
  }

  websiteHref(): string {
    const v = this.profileUser()?.website?.trim();
    if (!v) return '';
    return /^https?:\/\//i.test(v) ? v : `https://${v}`;
  }

  telegramHref(): string {
    const v = this.profileUser()?.telegram?.trim();
    if (!v) return '';
    if (/^https?:\/\//i.test(v)) return v;
    return `https://t.me/${v.replace(/^@/, '')}`;
  }

  githubHref(): string {
    const v = this.profileUser()?.github?.trim();
    if (!v) return '';
    if (/^https?:\/\//i.test(v)) return v;
    return `https://github.com/${v.replace(/^@/, '')}`;
  }

  async addFriend(): Promise<void> {
    const target = this.profileUser();
    if (!target) return;
    const ok = await this.friendsService.sendFriendRequest(target.id);
    if (ok) this.notify('Заявка отправлена', 'success');
    else this.notify('Не удалось отправить заявку');
  }

  async acceptFriend(): Promise<void> {
    const rel = this.relation();
    if (!rel) return;
    const ok = await this.friendsService.acceptRequest(rel.id);
    if (ok) this.notify('Заявка принята', 'success');
  }

  async declineFriend(): Promise<void> {
    const rel = this.relation();
    if (!rel) return;
    await this.friendsService.removeFriendship(rel.id);
  }

  async cancelOutgoing(): Promise<void> {
    const rel = this.relation();
    if (!rel) return;
    await this.friendsService.removeFriendship(rel.id);
  }

  async removeFriend(): Promise<void> {
    const rel = this.relation();
    if (!rel) return;
    await this.friendsService.removeFriendship(rel.id);
    this.notify('Пользователь удалён из друзей');
  }
}
