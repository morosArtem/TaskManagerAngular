import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TaskStatusPipe, Task, TaskStatus } from '../../../shared';

@Component({
  selector: 'app-task-card',
  imports: [TaskStatusPipe, RouterLink],
  templateUrl: './task-card.html',
  styleUrl: './task-card.css'
})
export class TaskCard {
  task = input.required<Task>();
  statusChange = output<{ id: number; status: TaskStatus }>();
  remove = output<number>();

  onChangeStatus(status: TaskStatus) {
    this.statusChange.emit({ id: this.task().id, status });
  }

  onRemove() {
    this.remove.emit(this.task().id);
  }
}
