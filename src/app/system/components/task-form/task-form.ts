import { Component, inject, output, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { Task, TaskPriority, AuthService } from '../../../shared';

@Component({
  selector: 'app-task-form',
  imports: [FormsModule],
  templateUrl: './task-form.html',
  styleUrl: './task-form.css'
})
export class TaskForm {
  private auth = inject(AuthService);

  title = signal('');
  description = signal('');
  priority = signal<TaskPriority>('medium');

  created = output<Omit<Task, 'id'>>();

  submit(form: NgForm): void {
    if (form.invalid || !this.title().trim()) return;

    const userId = this.auth.currentUser()?.id ?? 0;

    this.created.emit({
      title: this.title().trim(),
      description: this.description().trim(),
      priority: this.priority(),
      status: 'todo',
      assigneeId: userId,   // для статистики админа
      createdBy: userId,
      createdAt: new Date().toISOString(),
      dueDate: new Date().toISOString().slice(0, 10)
    });

    form.resetForm();
    this.title.set('');
    this.description.set('');
    this.priority.set('medium');
  }
}
