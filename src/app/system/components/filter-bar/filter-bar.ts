// src/app/system/components/filter-bar/filter-bar.ts
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TaskService } from '../../../shared/services/task.service';
import { TaskPriority, TaskStatus } from '../../../shared/interfaces/models';

@Component({
  selector: 'app-filter-bar',
  imports: [FormsModule],
  templateUrl: './filter-bar.html',
  styleUrl: './filter-bar.css'
})
export class FilterBar {
  taskService = inject(TaskService);

  setStatus(value: 'all' | TaskStatus) {
    this.taskService.statusFilter.set(value);
  }

  setPriority(value: 'all' | TaskPriority) {
    this.taskService.priorityFilter.set(value);
  }
}
