import { Controller, Get, Post, Body, Delete, Param, Patch } from '@nestjs/common';
import { TasksService } from './tasks.service';
import { Task } from './task.entity';

@Controller('tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Get()
  async getAllTasks(): Promise<Task[]> {
    return this.tasksService.getAllTasks();
  }

  @Get('filter/:status')
  async filterTasks(@Param('status') status: 'pending' | 'completed'): Promise<Task[]> {
    return this.tasksService.filterTasks(status);
  }

  @Get(':id')
  async getTaskById(@Param('id') id: string): Promise<Task | null> {
    return this.tasksService.getTaskById(id);
  }

  @Post()
  async createTask(@Body() body: { title: string; description?: string }): Promise<Task> {
    return this.tasksService.createTask(body.title, body.description);
  }

  @Patch(':id')
  async updateTask(
    @Param('id') id: string,
    @Body() body: Partial<Task>,
  ): Promise<Task | null> {
    return this.tasksService.updateTask(id, body);
  }

  @Delete(':id')
  async deleteTask(@Param('id') id: string): Promise<{ success: boolean }> {
    const success = await this.tasksService.deleteTask(id);
    return { success };
  }
}
