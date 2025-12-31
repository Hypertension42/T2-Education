import { IsOptional, IsString } from 'class-validator';

export class RequestEvaluationDto {
  @IsOptional()
  @IsString()
  notes?: string;
}
