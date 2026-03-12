import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { FastMCP } from 'fastmcp';
import { z } from 'zod';
import { TasksService } from '../tasks/tasks.service';
import * as dotenv from 'dotenv';

dotenv.config();

@Injectable()
export class McpService implements OnModuleInit, OnModuleDestroy {
  private server: FastMCP;

  constructor(private readonly tasksService: TasksService) {
    this.server = new FastMCP({
      name: 'NestJS-Integrated-MCP',
      version: '1.0.0',
      authenticate: async (request: any) => {
        const apiKey = request.headers['x-api-key'];
        if (apiKey !== process.env.MCP_API_KEY) {
          console.error(`[MCP] Authentication failed. Expected: ${process.env.MCP_API_KEY}, Received: ${apiKey}`);
          throw new Error('Unauthorized: Invalid API Key');
        }
        console.log('[MCP] Authentication successful');
        return { authenticated: true };
      },
    });
  }

  onModuleInit() {
    this.registerTools();
    this.registerResourcesAndPrompts();
    
    const port = Number(process.env.MCP_PORT) || 3002;
    this.server.start({
      transportType: 'httpStream',
      httpStream: {
        port: port,
      },
    });
    console.log(`[MCP] Server started on port ${port}`);
  }

  onModuleDestroy() {
    // FastMCP doesn't have a stop() method in the basic snippets, 
    // but in a real app you'd close resources here.
  }

  private registerResourcesAndPrompts() {
    /**
     * Resource: Task Summary
     */
    this.server.addResource({
      uri: 'tasks://summary',
      name: 'Task Summary',
      description: 'A summary of all tasks including pending and completed counts.',
      mimeType: 'text/plain',
      load: async () => {
        const tasks = await this.tasksService.getAllTasks();
        const total = tasks.length;
        const completed = tasks.filter((t: any) => t.status === 'completed').length;
        const pending = tasks.filter((t: any) => t.status === 'pending').length;
        
        return {
          text: `Task Summary\nTotal: ${total}\nCompleted: ${completed}\nPending: ${pending}`,
          mimeType: 'text/plain',
        };
      },
    });

    /**
     * Prompt: Plan Daily Tasks
     */
    this.server.addPrompt({
      name: 'plan_tasks',
      description: 'Help the user plan their daily tasks by prioritizing pending tasks.',
      arguments: [
        {
          name: 'focusArea',
          description: 'The specific area to focus on for today (e.g., frontend, backend, bug fixes)',
          required: false,
        }
      ],
      load: async (args: { focusArea?: string }) => {
        const tasks = await this.tasksService.getAllTasks();
        const pendingTasks = tasks.filter((t: any) => t.status === 'pending');
        const taskDescriptions = pendingTasks.map((t: any) => `- [${t.title}] (ID: ${t.id}) - ${t.description || 'No description'}`).join('\n');
        
        let promptText = `You are an AI assistant helping a developer plan their day. Here are their pending tasks:\n${taskDescriptions}\n`;
        if (args.focusArea) {
           promptText += `\nThe developer wants to prioritize tasks related to: ${args.focusArea}.\n`;
        }
        promptText += `Please suggest a prioritized list of at most 3-5 tasks to tackle today with explanations.`;
        
        return promptText;
      }
    });
  }

  private registerTools() {
    /**
     * Tool: List Tasks (Internal Call)
     */
    this.server.addTool({
      name: 'list_tasks',
      description: 'Retrieve a list of all tasks directly from the NestJS service.',
      execute: async () => {
        const tasks = await this.tasksService.getAllTasks();
        return JSON.stringify(tasks, null, 2);
      },
    });

    /**
     * Tool: Create Task (Internal Call)
     */
    this.server.addTool({
      name: 'create_task',
      description: 'Create a new task directly in the NestJS service.',
      parameters: z.object({
        title: z.string(),
        description: z.string().optional(),
      }),
      execute: async (args) => {
        const task = await this.tasksService.createTask(args.title, args.description);
        return `Task created successfully: ${JSON.stringify(task)}`;
      },
    });

    /**
     * Tool: Delete Task (Internal Call)
     */
    this.server.addTool({
      name: 'delete_task',
      description: 'Remove a task directly from the NestJS service by ID.',
      parameters: z.object({
        id: z.string(),
      }),
      execute: async (args) => {
        const success = await this.tasksService.deleteTask(args.id);
        return success ? `Task ${args.id} deleted successfully.` : `Task ${args.id} not found.`;
      },
    });

    /**
     * Tool: Get Task by ID (Internal Call)
     */
    this.server.addTool({
      name: 'get_task_by_id',
      description: 'Retrieve the logical details of a specific task using its UUID.',
      parameters: z.object({
        id: z.string(),
      }),
      execute: async (args) => {
        const task = await this.tasksService.getTaskById(args.id);
        return task ? JSON.stringify(task, null, 2) : `Task ${args.id} not found.`;
      },
    });

    /**
     * Tool: Update Task (Internal Call)
     */
    this.server.addTool({
      name: 'update_task',
      description: 'Update a task\'s title, description, or status.',
      parameters: z.object({
        id: z.string(),
        title: z.string().optional(),
        description: z.string().optional(),
        status: z.enum(['pending', 'completed']).optional(),
      }),
      execute: async (args) => {
        const { id, ...updates } = args;
        const task = await this.tasksService.updateTask(id, updates);
        return task ? `Task updated: ${JSON.stringify(task)}` : `Task ${id} not found.`;
      },
    });

    /**
     * Tool: Complete Task (Internal Call)
     */
    this.server.addTool({
      name: 'complete_task',
      description: 'Quickly mark a task\'s status as completed.',
      parameters: z.object({
        id: z.string(),
      }),
      execute: async (args) => {
        const task = await this.tasksService.updateTask(args.id, { status: 'completed' });
        return task ? `Task marked as completed: ${JSON.stringify(task)}` : `Task ${args.id} not found.`;
      },
    });

    /**
     * Tool: Filter Tasks (Internal Call)
     */
    this.server.addTool({
      name: 'filter_tasks',
      description: 'Retrieve a list of tasks filtered by their status (pending or completed).',
      parameters: z.object({
        status: z.enum(['pending', 'completed']),
      }),
      execute: async (args) => {
        const tasks = await this.tasksService.filterTasks(args.status);
        return JSON.stringify(tasks, null, 2);
      },
    });
  }
}
