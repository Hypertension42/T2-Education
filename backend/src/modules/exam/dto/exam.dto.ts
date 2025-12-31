import {
  IsUUID,
  IsString,
  IsInt,
  IsOptional,
  IsArray,
  IsEnum,
  Min,
  Max,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * 难度分布配置
 */
export class DifficultyDistributionDto {
  @ApiPropertyOptional({ description: '简单题数量', example: 5 })
  @IsOptional()
  @IsInt()
  @Min(0)
  easy?: number;

  @ApiPropertyOptional({ description: '中等题数量', example: 10 })
  @IsOptional()
  @IsInt()
  @Min(0)
  medium?: number;

  @ApiPropertyOptional({ description: '困难题数量', example: 5 })
  @IsOptional()
  @IsInt()
  @Min(0)
  hard?: number;
}

/**
 * 创建考试配置 DTO
 */
export class CreateExamDto {
  @ApiPropertyOptional({ description: '科目ID（单选模式）' })
  @IsOptional()
  @IsUUID()
  subjectId?: string;

  @ApiPropertyOptional({ description: '科目ID列表（多选模式）' })
  @IsOptional()
  @IsArray()
  @IsUUID(undefined, { each: true })
  subjectIds?: string[];

  @ApiPropertyOptional({ description: '考试名称', example: '医学综合模拟测试' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ description: '知识点ID列表' })
  @IsOptional()
  @IsArray()
  @IsUUID(undefined, { each: true })
  knowledgePointIds?: string[];

  @ApiPropertyOptional({
    description: '难度分布',
    type: DifficultyDistributionDto,
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => DifficultyDistributionDto)
  difficultyDistribution?: DifficultyDistributionDto;

  @ApiPropertyOptional({ description: '总题目数量', example: 20 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  totalQuestions?: number;

  @ApiPropertyOptional({ description: '总分', example: 100 })
  @IsOptional()
  @IsInt()
  @Min(1)
  totalScore?: number;

  @ApiPropertyOptional({ description: '时间限制（分钟）', example: 60 })
  @IsOptional()
  @IsInt()
  @Min(1)
  timeLimit?: number;

  @ApiPropertyOptional({
    description: '题型',
    example: ['single_choice', 'multiple_choice'],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  questionTypes?: string[];
}

/**
 * 提交单题答案 DTO
 */
export class SubmitExamAnswerDto {
  @ApiProperty({ description: '考试会话ID' })
  @IsUUID()
  examSessionId: string;

  @ApiProperty({ description: '题目ID' })
  @IsUUID()
  questionId: string;

  @ApiProperty({ description: '用户答案', example: ['A'] })
  @IsArray()
  @IsString({ each: true })
  userAnswer: string[];

  @ApiProperty({ description: '答题用时（秒）', example: 30 })
  @IsInt()
  @Min(0)
  timeSpent: number;
}

/**
 * 交卷 DTO
 */
export class FinishExamDto {
  @ApiProperty({ description: '考试会话ID' })
  @IsUUID()
  examSessionId: string;

  @ApiProperty({ description: '总用时（秒）', example: 1800 })
  @IsInt()
  @Min(0)
  totalTimeSpent: number;
}

/**
 * 添加错题 DTO
 */
export class AddToWrongBookDto {
  @ApiProperty({ description: '考试答题记录ID列表' })
  @IsArray()
  @IsUUID(undefined, { each: true })
  examAnswerIds: string[];
}

/**
 * 换题 DTO
 */
export class ReplaceQuestionsDto {
  @ApiProperty({ description: '考试会话ID' })
  @IsUUID()
  examSessionId: string;

  @ApiProperty({ description: '要替换的题目ID列表' })
  @IsArray()
  @IsUUID(undefined, { each: true })
  questionIds: string[];
}

/**
 * 查询用户考试记录 DTO
 */
export class QueryExamHistoryDto {
  @ApiPropertyOptional({ description: '页码', example: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  page?: number = 1;

  @ApiPropertyOptional({ description: '每页数量', example: 10 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(50)
  @Type(() => Number)
  limit?: number = 10;

  @ApiPropertyOptional({ description: '科目ID' })
  @IsOptional()
  @IsUUID()
  subjectId?: string;

  @ApiPropertyOptional({ description: '状态筛选' })
  @IsOptional()
  @IsEnum(['in_progress', 'completed', 'abandoned'])
  status?: string;
}
