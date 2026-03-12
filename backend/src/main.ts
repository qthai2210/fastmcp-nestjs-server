import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors(); // Allow MCP server to call this API
  await app.listen(5000);
  console.log('Backend REST API is running on: http://localhost:5000');
}
bootstrap();
