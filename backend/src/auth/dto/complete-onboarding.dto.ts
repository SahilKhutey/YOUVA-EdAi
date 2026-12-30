import { IsInt, IsOptional, Max, Min } from 'class-validator';

export class CompleteOnboardingDto {
  @IsOptional()
  @IsInt()
  @Min(10)
  @Max(100000)
  weeklyXpTarget?: number;

  @IsOptional()
  @IsInt()
  @Min(5)
  @Max(10080)
  weeklyStudyMinutes?: number;
}
