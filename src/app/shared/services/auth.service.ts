import { Injectable, inject, signal, computed, effect } from '@angular/core';
import { Router } from '@angular/router';
import { User, Role } from '../interfaces/models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private router = inject(Router);

  private _currentUser = signal<User | null>(this.restoreUser());

  readonly currentUser = this._currentUser.asReadonly();
  readonly isAuthenticated = computed(() => this._currentUser() !== null);
  readonly role = computed<Role | null>(() => this._currentUser()?.role ?? null);
  readonly isAdmin = computed(() => this.role() === 'admin');

  constructor() {
    effect(() => {
      const user = this._currentUser();
      if (user) {
        localStorage.setItem('user', JSON.stringify(user));
      } else {
        localStorage.removeItem('user');
      }
    });
  }

  private restoreUser(): User | null {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  }

  loginSuccess(user: User): void {
    this._currentUser.set(user);
  }

  updateCurrentUser(user: User): void {
    this._currentUser.set(user);
  }

  logout(): void {
    this._currentUser.set(null);
    localStorage.removeItem('user');
    this.router.navigate(['/auth/login']);
  }

  hasRole(role: Role): boolean {
    return this.role() === role;
  }
}
