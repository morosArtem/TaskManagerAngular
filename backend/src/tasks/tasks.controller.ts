import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Put } from '@nestjs/common';
import { TasksService, Task } from './tasks.service';
import { NotFoundException } from '@nestjs/common';

@Controller('tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Get()
  findAll(): Task[] {
    return this.tasksService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number): Task {
    const task = this.tasksService.findOne(id);
    if (!task) throw new NotFoundException('Задача не найдена');
    return task;
  }

  @Post()
  create(@Body() body: Omit<Task, 'id'>): Task {
    return this.tasksService.create(body);
  }

  @Put(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() body: Partial<Task>): Task {
    const updated = this.tasksService.update(id, body);
    if (!updated) throw new NotFoundException('Задача не найдена');
    return updated;
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number): { success: boolean } {
    const ok = this.tasksService.remove(id);
    if (!ok) throw new NotFoundException('Задача не найдена');
    return { success: true };
  }
}
