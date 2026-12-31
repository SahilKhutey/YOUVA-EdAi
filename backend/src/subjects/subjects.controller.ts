import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { SubjectsService } from './subjects.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../auth/role.enum';
import { CreateSubjectDto, CreateTopicDto } from './dto/subject.dto';

@Controller('subjects')
@UseGuards(JwtAuthGuard)
export class SubjectsController {
  constructor(private readonly subjectsService: SubjectsService) {}

  @Get()
  findAll() {
    return this.subjectsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.subjectsService.findOne(id);
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(Role.TEACHER, Role.ADMIN)
  createSubject(@Body() dto: CreateSubjectDto) {
    return this.subjectsService.createSubject(dto.name, dto.description);
  }

  @Post(':id/topics')
  @UseGuards(RolesGuard)
  @Roles(Role.TEACHER, Role.ADMIN)
  createTopic(@Param('id') id: string, @Body() dto: CreateTopicDto) {
    return this.subjectsService.createTopic(id, dto.title, dto.description);
  }
}
