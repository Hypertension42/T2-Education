import { IsUUID, IsArray, IsInt, IsOptional, Min } from 'class-validator';

export class SubmitAnswerDto {
  @IsUUID()
  questionId: string;

  @IsArray()
  userAnswer: string[];

  @IsOptional()
  @IsInt()
  @Min(0)
  timeSpent?: number;
}
