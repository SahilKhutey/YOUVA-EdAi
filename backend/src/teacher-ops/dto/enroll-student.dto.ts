import { IsArray, IsEmail, IsOptional, IsString } from 'class-validator';

export class EnrollStudentDto {
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  studentIds?: string[];

  @IsOptional()
  @IsArray()
  @IsEmail({}, { each: true })
  emails?: string[];
}
