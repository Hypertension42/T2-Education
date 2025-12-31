import { IsString, IsBoolean, IsOptional, MaxLength } from 'class-validator';

/**
 * 更新协议 DTO（管理端，仅草稿状态可更新）
 */
export class UpdateAgreementDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  title?: string;

  @IsOptional()
  @IsString()
  content?: string;

  @IsOptional()
  @IsBoolean()
  isRequired?: boolean;
}
