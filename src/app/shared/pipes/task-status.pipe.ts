import { Pipe, PipeTransform } from '@angular/core';
import { TaskStatus } from '../interfaces/models';

@Pipe({
  name: 'taskStatus'
})
export class TaskStatusPipe implements PipeTransform {
  transform(status: TaskStatus): string {
    const map: Record<TaskStatus, string> = {
      todo: 'К выполнению',
      in_progress: 'В работе',
      done: 'Выполнено'
    };
    return map[status] ?? status;
  }
}
