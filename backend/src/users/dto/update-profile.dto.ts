import { IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  name?: string;

  // 72 is bcrypt's input limit; longer passwords are silently truncated.
  @IsOptional()
  @IsString()
  @MinLength(8)
  @MaxLength(72)
  password?: string;

  @IsOptional()
  @IsIn(['CHILD', 'TEEN', 'ADULT'])
  cognitiveLevel?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  gradeLevel?: string;
}
