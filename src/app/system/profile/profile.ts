import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { UserService, AuthService, FriendsService, User } from '../../shared';

@Component({
  selector: 'app-profile',
  imports: [FormsModule, RouterLink],
  templateUrl: './profile.html',
  styleUrl: './profile.css'
})
export class Profile implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  userService = inject(UserService);
  auth = inject(AuthService);
  friendsService = inject(FriendsService);

  userId = signal<number | null>(null);

  name = signal('');
  email = signal('');
  bio = signal('');
  avatarUrl = signal('');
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
    const id = this.userId();
    const me = this.auth.currentUser();
    if (id === null || (me && id === me.id)) {
      return this.friendsService.friends().length;
    }
    return 0;
  });

  canSeeEmail = computed(() => {
    const me = this.auth.currentUser();
    const target = this.profileUser();
    if (!me || !target) return false;
    if (me.id === target.id) return true;
    if (me.role === 'admin') return true;
    return this.friendsService.isFriend(target.id);
  });

  async ngOnInit(): Promise<void> {
    if (!this.userService.users().length) {
      await this.userService.loadUsers();
    }
    if (!this.friendsService.friendships().length) {
      await this.friendsService.loadFriendships();
    }

    this.route.paramMap.subscribe(params => {
      const idParam = params.get('id');
      const id = idParam ? Number(idParam) : null;
      this.userId.set(id !== null && !isNaN(id) ? id : null);
      this.avatarError.set(false);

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
    if (url && !/^https?:\/\//i.test(url)) {
      url = 'https://' + url;
    }

    const patch: Partial<User> = {
      name: this.name().trim(),
      email: this.email().trim(),
      bio: this.bio().trim(),
      avatarUrl: url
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

  async addFriend(): Promise<void> {
    const target = this.profileUser();
    if (!target) return;
    const ok = await this.friendsService.sendFriendRequest(target.id);
    if (ok) this.notify('Заявка отправлена', 'success');
    else this.notify('Не удалось отправить заявку');
  }
}
