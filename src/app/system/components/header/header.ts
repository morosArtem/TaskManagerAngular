import { Component, inject } from '@angular/core';
import { AsyncPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { interval, map, Observable } from 'rxjs';
import { AuthService, DropdownDirective } from '../../../shared';

@Component({
  selector: 'app-header',
  imports: [DatePipe, AsyncPipe, RouterLink, DropdownDirective],
  templateUrl: './header.html',
  styleUrl: './header.css'
})
export class Header {
  auth = inject(AuthService);

  /** Асинхронное связывание через пайп async */
  clock$: Observable<Date> = interval(1000).pipe(map(() => new Date()));

  onLogout(): void {
    this.auth.logout();
  }
}
