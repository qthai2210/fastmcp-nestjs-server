import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Task } from './task.entity';

@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(Task)
    private tasksRepository: Repository<Task>,
  ) {}

  async getAllTasks(): Promise<Task[]> {
    return this.tasksRepository.find();
  }

  async createTask(title: string, description?: string): Promise<Task> {
    const newTask = this.tasksRepository.create({
      title,
      description,
      status: 'pending',
    });
    return this.tasksRepository.save(newTask);
  }

  async getTaskById(id: string): Promise<Task | null> {
    return this.tasksRepository.findOneBy({ id });
  }

  async updateTask(id: string, updates: Partial<Task>): Promise<Task | null> {
    await this.tasksRepository.update(id, updates);
    return this.getTaskById(id);
  }

  async filterTasks(status: 'pending' | 'completed'): Promise<Task[]> {
    return this.tasksRepository.findBy({ status });
  }

  async deleteTask(id: string): Promise<boolean> {
    const result = await this.tasksRepository.delete(id);
    return (result.affected ?? 0) > 0;
  }
}
