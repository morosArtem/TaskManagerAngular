import { Routes } from '@angular/router';
import { System } from './system';
import { Dashboard } from './dashboard/dashboard';
import { Tasks } from './tasks/tasks';
import { TaskDetail } from './task-detail/task-detail';
import { Friends } from './friends/friends';
import { Profile } from './profile/profile';
import { Admin } from './admin/admin';
import { Feed } from './feed/feed';
import { authGuard, roleGuard } from '../shared';

export const SYSTEM_ROUTES: Routes = [
  {
    path: 'system',
    component: System,
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', component: Dashboard },
      { path: 'tasks', component: Tasks },
      { path: 'tasks/:id', component: TaskDetail },
      { path: 'friends', component: Friends },
      { path: 'feed', component: Feed },
      { path: 'profile', component: Profile },
      { path: 'profile/:id', component: Profile },
      { path: 'admin', component: Admin, canActivate: [roleGuard(['admin'])] }
    ]
  }
];
