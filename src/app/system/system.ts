import { Component, OnInit, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Sidebar } from './components/sidebar/sidebar';
import { Header } from './components/header/header';
import { UserService, FriendsService } from '../shared';

@Component({
  selector: 'app-system',
  imports: [RouterOutlet, Sidebar, Header],
  templateUrl: './system.html',
  styleUrl: './system.css'
})
export class System implements OnInit {
  private userService = inject(UserService);
  private friendsService = inject(FriendsService);

  ngOnInit(): void {
    if (!this.userService.users().length) {
      this.userService.loadUsers();
    }
    this.friendsService.loadFriendships();
  }
}
