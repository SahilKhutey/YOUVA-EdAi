import {
  Controller,
  Post,
  Get,
  Body,
  UseGuards,
  Request,
} from '@nestjs/common';
import { PracticeService } from './practice.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { GenerateQuizDto, SubmitQuizDto } from './dto/practice.dto';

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
}
