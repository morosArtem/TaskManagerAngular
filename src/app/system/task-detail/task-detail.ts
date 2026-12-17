import { Component, computed, effect, inject, input, OnInit, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TaskPriority, TaskStatus, TaskService } from '../../shared';

@Component({
  selector: 'app-task-detail',
  imports: [FormsModule, RouterLink],
  templateUrl: './task-detail.html',
  styleUrl: './task-detail.css'
})
export class TaskDetail implements OnInit {
  taskService = inject(TaskService);
  private router = inject(Router);

  id = input.required<string>();

  task = computed(() =>
    this.taskService.visibleTasks().find(t => t.id === Number(this.id())) ?? null
  );

  title = signal('');
  description = signal('');
  priority = signal<TaskPriority>('medium');
  status = signal<TaskStatus>('todo');
  dueDate = signal('');

  hasChanges = computed(() => {
    const t = this.task();
    if (!t) return false;
    return (
      this.title().trim() !== t.title ||
      this.description().trim() !== (t.description ?? '') ||
      this.priority() !== t.priority ||
      this.status() !== t.status ||
      this.dueDate() !== (t.dueDate ?? '')
    );
  });

  constructor() {
    effect(() => {
      const t = this.task();
      if (t) {
        this.title.set(t.title);
        this.description.set(t.description);
        this.priority.set(t.priority);
        this.status.set(t.status);
        this.dueDate.set(t.dueDate);
      }
    });
  }

  async ngOnInit(): Promise<void> {
    if (!this.taskService.tasks().length) {
      await this.taskService.loadTasks();
    }
  }

  async save(form: NgForm): Promise<void> {
    if (form.invalid || !this.task() || !this.hasChanges()) return;

    const ok = await this.taskService.updateTask(this.task()!.id, {
      title: this.title().trim(),
      description: this.description().trim(),
      priority: this.priority(),
      status: this.status(),
      dueDate: this.dueDate()
    });

    if (ok) {
      await this.router.navigate(['/system/tasks']);
    }
  }

  async remove(): Promise<void> {
    if (!this.task()) return;
    const ok = await this.taskService.deleteTask(this.task()!.id);
    if (ok) await this.router.navigate(['/system/tasks']);
  }
}
