import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('health')
  getHealth() {
    return {
      status: 'ok',
      uptimeSeconds: Math.round(process.uptime()),
      questionSource: (process.env.QUESTION_SOURCE || 'BANK').toUpperCase(),
      aiFeaturesEnabled: (process.env.ENABLE_AI_FEATURES ?? 'false').toLowerCase() === 'true',
      forumEnabled: (process.env.ENABLE_FORUM ?? 'false').toLowerCase() === 'true',
    };
  }
}
