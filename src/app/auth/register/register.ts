import { Component, OnInit, inject, signal } from '@angular/core';
import { AbstractControl, FormControl, FormGroup, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { SHARED_FORMS, UserService, Message } from '../../shared';

@Component({
  selector: 'app-register',
  imports: [SHARED_FORMS, RouterLink],
  templateUrl: './register.html',
  styleUrl: './register.css'
})
export class Register implements OnInit {
  private userService = inject(UserService);
  private router = inject(Router);

  form!: FormGroup;
  message = signal<Message>({ type: 'danger', text: '' });

  ngOnInit(): void {
    this.form = new FormGroup(
      {
        email: new FormControl(
          null,
          [Validators.required, Validators.email],
          this.forbiddenEmails.bind(this)
        ),
        password: new FormControl(null, [
          Validators.required,
          Validators.minLength(6)
        ]),
        confirmPassword: new FormControl(null, [Validators.required]),
        name: new FormControl(null, [Validators.required]),
        agree: new FormControl(false, [Validators.requiredTrue])
      },
      { validators: this.passwordsMatch.bind(this) }
    );
  }

  // Проверка совпадения паролей на уровне группы
  passwordsMatch(group: AbstractControl): ValidationErrors | null {
    const password = group.get('password')?.value;
    const confirm = group.get('confirmPassword')?.value;
    return password === confirm ? null : { mismatch: true };
  }

  async forbiddenEmails(control: AbstractControl): Promise<ValidationErrors | null> {
    if (!control.value) return null;
    try {
      const user = await this.userService.getUserByEmail(control.value);
      return user ? { forbiddenEmail: true } : null;
    } catch {
      return null;
    }
  }

  async onSubmit(): Promise<void> {
    if (this.form.invalid) return;

    const { email, password, name } = this.form.value;

    try {
      await this.userService.createNewUser({
        email,
        password,
        name,
        role: 'user'
      });

      await this.router.navigate(['/auth/login'], {
        queryParams: { nowCanLogin: true }
      });
    } catch {
      // ошибка уже показана глобальным оверлеем через HttpService
    }
  }
}
