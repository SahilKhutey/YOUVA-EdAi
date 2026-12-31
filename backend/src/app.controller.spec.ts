import { ServiceUnavailableException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaService } from './prisma/prisma.service';

describe('AppController', () => {
  let appController: AppController;
  let prisma: { ping: jest.Mock };

  beforeEach(async () => {
    prisma = { ping: jest.fn().mockResolvedValue(true) };
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        AppService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('root', () => {
    it('should return "Hello World!"', () => {
      expect(appController.getHello()).toBe('Hello World!');
    });
  });

  describe('health endpoints', () => {
    it('returns liveness metadata without secrets', () => {
      const res = appController.getHealth();
      expect(res.status).toBe('ok');
      expect(typeof res.uptimeSeconds).toBe('number');
    });

    it('returns ready when database ping succeeds and 503 when it fails', async () => {
      expect(await appController.getReadiness()).toEqual({ status: 'ready', db: 'up' });
      prisma.ping.mockResolvedValueOnce(false);
      await expect(appController.getReadiness()).rejects.toBeInstanceOf(ServiceUnavailableException);
    });
  });
});
