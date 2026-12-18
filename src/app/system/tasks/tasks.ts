import { Component, inject, OnInit } from '@angular/core';
import { TaskService } from '../../shared/services/task.service';
import { AuthService } from '../../shared/services/auth.service';
import { TaskForm } from '../components/task-form/task-form';
import { FilterBar } from '../components/filter-bar/filter-bar';
import { TaskCard } from '../components/task-card/task-card';
import { Task, TaskStatus } from '../../shared/interfaces/models';

@Component({
  selector: 'app-tasks',
  imports: [TaskForm, FilterBar, TaskCard],
  templateUrl: './tasks.html',
  styleUrl: './tasks.css'
})
export class Tasks implements OnInit {
  taskService = inject(TaskService);
  auth = inject(AuthService);

  ngOnInit(): void {
    this.taskService.loadTasks();
  }

  retry(): void {
    this.taskService.loadTasks();
  }

  async onCreate(task: Omit<Task, 'id'>): Promise<void> {
    await this.taskService.createTask({
      ...task,
      createdBy: this.auth.currentUser()?.id ?? 0
    });
  }

  async onStatusChange(e: { id: number; status: TaskStatus }): Promise<void> {
    await this.taskService.updateTask(e.id, { status: e.status });
  }

  async onRemove(id: number): Promise<void> {
    await this.taskService.deleteTask(id);
  }

  exportJson(): void {
    const data = JSON.stringify(this.taskService.filteredTasks(), null, 2);
    const blob = new Blob([data], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `tasks-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }
}
