import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { AppService } from './app.service';
import { PrismaService } from './prisma/prisma.service';

@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    private readonly prisma: PrismaService,
  ) {}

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

  @Get('health/ready')
  async getReadiness() {
    const dbUp = await this.prisma.ping();
    if (!dbUp) {
      throw new ServiceUnavailableException({ status: 'degraded', db: 'down' });
    }
    return { status: 'ready', db: 'up' };
  }
}
