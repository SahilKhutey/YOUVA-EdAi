import {
  Controller,
  Post,
  Get,
  Delete,
  Param,
  Body,
  UseGuards,
  Request,
} from '@nestjs/common';
import { PracticeService } from './practice.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../auth/role.enum';
import { GenerateQuizDto, SubmitQuizDto } from './dto/practice.dto';
import { CreateBankQuestionDto, ImportBankFileDto } from './dto/bank-question.dto';

@Controller('practice')
@UseGuards(JwtAuthGuard)
export class PracticeController {
  constructor(private readonly practiceService: PracticeService) {}

  @Post('generate')
  async generateQuiz(@Request() req: any, @Body() body: GenerateQuizDto) {
    return this.practiceService.generateQuiz(req.user.userId, body.topicId, req.user.role);
  }

  @Post('submit')
  async submitQuiz(
    @Request() req: any,
    @Body() body: SubmitQuizDto,
  ) {
    return this.practiceService.submitQuiz(
      body.sessionId,
      req.user.userId,
      body.answers,
    );
  }

  @Get('tests')
  async getTests(@Request() req: any) {
    return this.practiceService.getTests(req.user.userId);
  }

  @Get('bank/:topicId')
  @UseGuards(RolesGuard)
  @Roles(Role.TEACHER, Role.ADMIN)
  async listBankQuestions(@Param('topicId') topicId: string) {
    return this.practiceService.listBankQuestions(topicId);
  }

  @Post('bank/import')
  @UseGuards(RolesGuard)
  @Roles(Role.TEACHER, Role.ADMIN)
  async importBankFile(@Body() body: ImportBankFileDto) {
    return this.practiceService.importBankFile(body);
  }

  @Post('bank/:topicId')
  @UseGuards(RolesGuard)
  @Roles(Role.TEACHER, Role.ADMIN)
  async addBankQuestion(@Param('topicId') topicId: string, @Body() body: CreateBankQuestionDto) {
    return this.practiceService.addBankQuestion(topicId, body);
  }

  @Delete('bank/questions/:questionId')
  @UseGuards(RolesGuard)
  @Roles(Role.TEACHER, Role.ADMIN)
  async deleteBankQuestion(@Param('questionId') questionId: string) {
    return this.practiceService.deleteBankQuestion(questionId);
  }
}
