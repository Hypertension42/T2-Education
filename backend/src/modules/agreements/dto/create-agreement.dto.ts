import {
  IsString,
  IsEnum,
  IsBoolean,
  IsOptional,
  MaxLength,
} from 'class-validator';
import { AgreementCode } from '../entities';

/**
 * 创建协议 DTO（管理端）
 */
export class CreateAgreementDto {
  @IsEnum(AgreementCode)
  code: AgreementCode;

  @IsString()
  @MaxLength(200)
  title: string;

  @IsString()
  content: string;

  @IsString()
  @MaxLength(20)
  version: string;

  @IsOptional()
  @IsBoolean()
  isRequired?: boolean;
}
