import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsNotEmpty,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';

export class GenerateQuizDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  topicId: string;
}

export class PracticeAnswerDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  questionId: string;

  @IsString()
  @MaxLength(1000)
  answer: string;
}

export class SubmitQuizDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  sessionId: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => PracticeAnswerDto)
  answers: PracticeAnswerDto[];
}
