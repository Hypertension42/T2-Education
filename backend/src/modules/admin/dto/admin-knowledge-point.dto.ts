import {
  IsString,
  IsOptional,
  IsUUID,
  IsBoolean,
  IsInt,
  Min,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * 创建知识点 DTO
 */
export class CreateKnowledgePointDto {
  @ApiProperty({ description: '所属科目ID' })
  @IsUUID()
  subjectId: string;

  @ApiPropertyOptional({ description: '父知识点ID（空则为根节点）' })
  @IsOptional()
  @IsUUID()
  parentId?: string;

  @ApiProperty({ description: '知识点名称', maxLength: 100 })
  @IsString()
  @MaxLength(100)
  name: string;

  @ApiPropertyOptional({ description: '描述' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: '排序序号', default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

/**
 * 更新知识点 DTO
 */
export class UpdateKnowledgePointDto {
  @ApiPropertyOptional({ description: '知识点名称', maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  name?: string;

  @ApiPropertyOptional({ description: '描述' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: '排序序号' })
  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;

  @ApiPropertyOptional({ description: '是否启用' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

/**
 * 查询知识点 DTO
 */
export class QueryKnowledgePointsDto {
  @ApiPropertyOptional({ description: '科目ID' })
  @IsOptional()
  @IsUUID()
  subjectId?: string;

  @ApiPropertyOptional({ description: '父知识点ID' })
  @IsOptional()
  @IsUUID()
  parentId?: string;

  @ApiPropertyOptional({ description: '是否只获取根节点', default: false })
  @IsOptional()
  @IsBoolean()
  rootOnly?: boolean;

  @ApiPropertyOptional({ description: '是否启用' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ description: '搜索关键词' })
  @IsOptional()
  @IsString()
  search?: string;
}

/**
 * 移动知识点 DTO
 */
export class MoveKnowledgePointDto {
  @ApiPropertyOptional({ description: '新的父知识点ID（空则移动到根节点）' })
  @IsOptional()
  @IsUUID()
  newParentId?: string;

  @ApiPropertyOptional({ description: '新的排序位置' })
  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}
