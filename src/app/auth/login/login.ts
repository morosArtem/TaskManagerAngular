import { Component, OnInit, inject, signal } from '@angular/core';
import { NgClass } from '@angular/common';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Params, Router, RouterLink } from '@angular/router';
import { AuthService, UserService, SHARED_FORMS, Message } from '../../shared';

@Component({
  selector: 'app-login',
  imports: [SHARED_FORMS, RouterLink, NgClass],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login implements OnInit {
  private userService = inject(UserService);
  private authService = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  form!: FormGroup;
  message = signal<Message>({ type: 'danger', text: '' });

  ngOnInit(): void {
    this.form = new FormGroup({
      email: new FormControl(null, [Validators.required, Validators.email]),
      password: new FormControl(null, [Validators.required, Validators.minLength(6)])
    });

    this.route.queryParams.subscribe((params: Params) => {
      if (params['nowCanLogin']) {
        this.showMessage('Теперь вы можете зайти в систему', 'success');
      }
    });
  }

  async onSubmit(): Promise<void> {
    if (this.form.invalid) return;

    const formData = this.form.value;

    try {
      const res = await this.userService.login(formData.email, formData.password);

      if (!res.success || !res.user) {
        this.showMessage(res.message ?? 'Неверный email или пароль');
        return;
      }

      this.message.set({ type: 'success', text: '' });
      this.authService.loginSuccess(res.user);
      await this.router.navigate(['/system/dashboard']);
    } catch {
      // ошибка уже показана глобальным оверлеем через HttpService
    }
  }

  private showMessage(text: string, type: Message['type'] = 'danger'): void {
    this.message.set({ type, text });
    window.setTimeout(() => {
      this.message.update(m => ({ ...m, text: '' }));
    }, 5000);
  }
}
