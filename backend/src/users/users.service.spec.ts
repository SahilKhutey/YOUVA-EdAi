import { Test, TestingModule } from '@nestjs/testing';
import { UsersService, SAFE_USER_SELECT } from './users.service';
import { PrismaService } from '../prisma/prisma.service';

describe('UsersService', () => {
  let service: UsersService;
  let prisma: { user: { findUnique: jest.Mock; create: jest.Mock; update: jest.Mock } };

  beforeEach(async () => {
    prisma = {
      user: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
    };
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('findById uses an explicit safe select that omits the password hash', async () => {
    const safeRow = {
      id: 'u1',
      email: 'student@example.test',
      role: 'STUDENT',
      name: 'Fake Student',
      avatarUrl: null,
      cognitiveLevel: 'TEEN',
      gradeLevel: '8',
      onboardingComplete: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    prisma.user.findUnique.mockResolvedValue(safeRow);

    const result = await service.findById('u1');
    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { id: 'u1' },
      select: SAFE_USER_SELECT,
    });
    expect('password' in SAFE_USER_SELECT).toBe(false);
    expect((result as any).password).toBeUndefined();
  });

  it('updateProfile hashes passwords and returns safe fields without password', async () => {
    prisma.user.update.mockImplementation(async ({ data, select }) => ({
      id: 'u1',
      email: 'student@example.test',
      name: data.name ?? 'Old Name',
      role: 'STUDENT',
      cognitiveLevel: data.cognitiveLevel ?? 'TEEN',
      gradeLevel: data.gradeLevel ?? '8',
      avatarUrl: null,
      onboardingComplete: false,
      createdAt: new Date(),
      updatedAt: new Date(),
      ...(select?.password ? { password: data.password } : {}),
    }));

    const res = await service.updateProfile('u1', {
      name: '  Updated Name  ',
      password: 'new-long-password',
      gradeLevel: '9',
    });

    const callArg = prisma.user.update.mock.calls[0][0];
    expect(callArg.select).toEqual(SAFE_USER_SELECT);
    expect(callArg.data.name).toBe('Updated Name');
    expect(callArg.data.password).not.toBe('new-long-password');
    expect(String(callArg.data.password)).toMatch(/^\$2[aby]\$/);
    expect((res as any).password).toBeUndefined();
  });
});
