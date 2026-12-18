import { Routes } from '@angular/router';
import { Auth } from './auth/auth';
import { Login } from './auth/login/login';
import { Register } from './auth/register/register';
import { Rules } from './auth/rules/rules';
import { Error } from './error/error';
import { SYSTEM_ROUTES } from './system/system.routes';

export const routes: Routes = [
  { path: '', redirectTo: 'auth/login', pathMatch: 'full' },

  {
    path: 'auth',
    component: Auth,
    children: [
      { path: '', redirectTo: 'login', pathMatch: 'full' },
      { path: 'login', component: Login },
      { path: 'register', component: Register },
      { path: 'rules', component: Rules }
    ]
  },

  ...SYSTEM_ROUTES,

  { path: '**', component: Error }
];
