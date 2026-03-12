import { Module } from '@nestjs/common';
import { McpService } from './mcp.service';
import { TasksModule } from '../tasks/tasks.module';

@Module({
  imports: [TasksModule],
  providers: [McpService],
})
export class McpModule {}
