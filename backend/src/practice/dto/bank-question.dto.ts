import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class CreateBankQuestionDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  content: string;

  @IsArray()
  @ArrayMinSize(4)
  @ArrayMaxSize(4)
  @IsString({ each: true })
  options: string[];

  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  correctAnswer: string;

  @IsNumber()
  @Min(0.1)
  @Max(1.0)
  difficulty: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(1500)
  explanation: string;

  @IsBoolean()
  reviewed: boolean;

  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  reviewedBy: string;
}

export class ImportBankFileDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  subject: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  subjectDescription?: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  topic: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  topicDescription?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(200)
  @ValidateNested({ each: true })
  @Type(() => CreateBankQuestionDto)
  items: CreateBankQuestionDto[];
}
