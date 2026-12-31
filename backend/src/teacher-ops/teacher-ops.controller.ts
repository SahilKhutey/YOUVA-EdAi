import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Req,
  UseGuards,
  HttpCode,
  HttpStatus,
  BadRequestException,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../auth/role.enum';
import { TeacherDashboardService } from './services/teacher-dashboard.service';
import { Student360Service } from './services/student-360.service';
import { TeacherRecommendationService } from './services/teacher-recommendation.service';
import { TeacherInterventionOpsService } from './services/teacher-intervention-ops.service';
import { TeacherContentOpsService } from './services/teacher-content-ops.service';
import { TeacherAnalyticsOpsService } from './services/teacher-analytics-ops.service';
import { PrismaService } from '../prisma/prisma.service';
import { ScopeAuthorizationService } from '../auth/services/scope-authorization.service';
import { ResolveInterventionDto } from './dto/resolve-intervention.dto';
import { OverrideRecommendationDto } from './dto/override-recommendation.dto';
import { CreateClassDto } from './dto/create-class.dto';
import { EnrollStudentDto } from './dto/enroll-student.dto';
import { AssignContentDto } from './dto/assign-content.dto';
import { OverrideDifficultyDto } from './dto/override-difficulty.dto';
import { TeacherDifficultyOverrideService } from './services/teacher-difficulty-override.service';

@Controller('teacher')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.TEACHER, Role.ADMIN)
export class TeacherOpsController {
  constructor(
    private readonly dashboardService: TeacherDashboardService,
    private readonly student360Service: Student360Service,
    private readonly recommendationService: TeacherRecommendationService,
    private readonly interventionService: TeacherInterventionOpsService,
    private readonly contentOpsService: TeacherContentOpsService,
    private readonly analyticsService: TeacherAnalyticsOpsService,
    private readonly scopeAuth: ScopeAuthorizationService,
    private readonly prisma: PrismaService,
    private readonly difficultyOverride: TeacherDifficultyOverrideService,
  ) {}

  /** Set a student's target difficulty for a topic (teacher override). */
  @Post('students/:studentId/topics/:topicId/difficulty')
  async overrideDifficulty(
    @Req() req: any,
    @Param('studentId') studentId: string,
    @Param('topicId') topicId: string,
    @Body() dto: OverrideDifficultyDto,
  ) {
    return this.difficultyOverride.override(req.user.id, studentId, topicId, dto.value, dto.reason);
  }

  /**
   * Teacher Home / Dashboard Overview
   */
  @Get('dashboard')
  async getDashboard(@Req() req: any) {
    return this.dashboardService.getDashboardOverview(req.user.id);
  }

  /**
   * Scoped Student Roster
   */
  @Get('students')
  async getStudents(@Req() req: any) {
    return this.dashboardService.getScopedStudents(req.user.id);
  }

  /**
   * Student 360 Diagnostic View
   */
  @Get('students/:id')
  async getStudent360(@Req() req: any, @Param('id') studentId: string) {
    return this.student360Service.getStudent360(req.user.id, studentId);
  }

  /**
   * Intervention Queue (URGENT and REVIEW)
   */
  @Get('interventions')
  async getInterventions(@Req() req: any) {
    return this.interventionService.getInterventionQueue(req.user.id);
  }

  /**
   * Resolve Intervention
   */
  @Post('interventions/:id/resolve')
  @HttpCode(HttpStatus.OK)
  async resolveIntervention(
    @Req() req: any,
    @Param('id') interventionId: string,
    @Body() dto: ResolveInterventionDto,
  ) {
    return this.interventionService.resolveIntervention(req.user.id, interventionId, dto);
  }

  /**
   * AI Recommendations Queue
   */
  @Get('recommendations')
  async getRecommendations(@Req() req: any) {
    return this.recommendationService.getRecommendations(req.user.id);
  }

  /**
   * Approve AI Recommendation
   */
  @Post('recommendations/:id/approve')
  @HttpCode(HttpStatus.OK)
  async approveRecommendation(@Req() req: any, @Param('id') decisionId: string) {
    return this.recommendationService.approveRecommendation(req.user.id, decisionId);
  }

  /**
   * Authoritatively Override AI Recommendation
   */
  @Post('recommendations/:id/override')
  @HttpCode(HttpStatus.OK)
  async overrideRecommendation(
    @Req() req: any,
    @Param('id') decisionId: string,
    @Body() dto: OverrideRecommendationDto,
  ) {
    return this.recommendationService.overrideRecommendation(req.user.id, decisionId, dto);
  }

  /**
   * Instructional Classes
   */
  @Get('classes')
  async getClasses(@Req() req: any) {
    return this.prisma.teacherClass.findMany({
      where: req.user.role === Role.ADMIN ? {} : { teacherId: req.user.id },
      include: {
        enrollments: {
          include: { student: { select: { id: true, name: true, email: true } } },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Create Instructional Class
   */
  @Post('classes')
  @HttpCode(HttpStatus.CREATED)
  async createClass(@Req() req: any, @Body() dto: CreateClassDto) {
    return this.prisma.teacherClass.create({
      data: {
        teacherId: req.user.id,
        name: dto.name,
        subject: dto.subject,
        gradeLevel: dto.gradeLevel || null,
      },
    });
  }

  /**
   * Enroll Students into Class (by student IDs and/or exact email addresses)
   */
  @Post('classes/:id/enroll')
  @HttpCode(HttpStatus.OK)
  async enrollStudents(
    @Req() req: any,
    @Param('id') classId: string,
    @Body() dto: EnrollStudentDto,
  ) {
    await this.scopeAuth.assertTeacherClassScope(req.user.id, classId);

    const uniqueIds = [...new Set((dto.studentIds ?? []).map((id) => id.trim()).filter(Boolean))];
    const uniqueEmails = [...new Set((dto.emails ?? []).map((e) => e.trim().toLowerCase()).filter(Boolean))];
    if (uniqueIds.length === 0 && uniqueEmails.length === 0) {
      throw new BadRequestException('Provide at least one student ID or email address.');
    }

    const matchedIds = new Set<string>();

    if (uniqueIds.length > 0) {
      const byId = await this.prisma.user.findMany({
        where: { id: { in: uniqueIds }, role: Role.STUDENT },
        select: { id: true },
      });
      if (byId.length !== uniqueIds.length) {
        throw new BadRequestException('All enrolled entries must belong to existing STUDENT accounts.');
      }
      byId.forEach((s) => matchedIds.add(s.id));
    }

    if (uniqueEmails.length > 0) {
      const byEmail = await this.prisma.user.findMany({
        where: { email: { in: uniqueEmails }, role: Role.STUDENT },
        select: { id: true, email: true },
      });
      if (byEmail.length !== uniqueEmails.length) {
        throw new BadRequestException('All enrolled entries must belong to existing STUDENT accounts.');
      }
      byEmail.forEach((s) => matchedIds.add(s.id));
    }

    const enrollmentPromises = [...matchedIds].map((studentId) =>
      this.prisma.teacherClassEnrollment.upsert({
        where: { classId_studentId: { classId, studentId } },
        update: {},
        create: { classId, studentId },
      }),
    );

    return Promise.all(enrollmentPromises);
  }

  /**
   * Remove a student from an instructional class
   */
  @Delete('classes/:id/students/:studentId')
  @HttpCode(HttpStatus.OK)
  async removeStudentFromClass(
    @Req() req: any,
    @Param('id') classId: string,
    @Param('studentId') studentId: string,
  ) {
    await this.scopeAuth.assertTeacherClassScope(req.user.id, classId);
    const deleted = await this.prisma.teacherClassEnrollment.deleteMany({
      where: { classId, studentId },
    });
    return { removed: deleted.count };
  }

  /**
   * Delete an instructional class (enrollments cascade-delete)
   */
  @Delete('classes/:id')
  @HttpCode(HttpStatus.OK)
  async deleteClass(@Req() req: any, @Param('id') classId: string) {
    await this.scopeAuth.assertTeacherClassScope(req.user.id, classId);
    await this.prisma.teacherClass.delete({ where: { id: classId } });
    return { deleted: true, id: classId };
  }

  /**
   * Teacher Analytics & Agreement Rate
   */
  @Get('analytics')
  async getAnalytics(@Req() req: any) {
    return this.analyticsService.getScopedAnalytics(req.user.id);
  }

  /**
   * Content Authoring & Assignments
   */
  @Get('content')
  async getContent(@Req() req: any) {
    return this.contentOpsService.getTeacherContent(req.user.id);
  }

  /**
   * Publish Content Draft
   */
  @Post('content/publish/:id')
  @HttpCode(HttpStatus.OK)
  async publishContent(@Req() req: any, @Param('id') contentId: string) {
    return this.contentOpsService.publishContent(req.user.id, contentId);
  }

  /**
   * Assign Published Content
   */
  @Post('content/assign')
  @HttpCode(HttpStatus.OK)
  async assignContent(@Req() req: any, @Body() dto: AssignContentDto) {
    return this.contentOpsService.assignContent(req.user.id, dto);
  }
}
