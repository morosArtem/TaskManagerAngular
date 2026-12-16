import { Component, inject } from '@angular/core';
import { ErrorService } from '../../../shared/services/error.service';

@Component({
  selector: 'app-error-overlay',
  standalone: true,
  templateUrl: './error-overlay.html',
  styleUrl: './error-overlay.css'
})
export class ErrorOverlayComponent {
  errorService = inject(ErrorService);

  retry(): void {
    this.errorService.clear();
    window.location.reload();
  }
}
