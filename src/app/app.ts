import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ErrorOverlayComponent } from './system/components/error-overlay/error-overlay';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, ErrorOverlayComponent],
  templateUrl: './app.html',
})
export class App {}
