import { IsOptional, IsEnum, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AgreementCode, SignatureType } from '../entities';

/**
 * 查询生效协议 DTO
 */
export class QueryActiveAgreementsDto {
  @ApiProperty({
    description: '逗号分隔的协议代码',
    example: 'user_service,privacy_policy',
  })
  @IsString()
  codes: string;

  /**
   * 解析协议代码数组
   */
  getCodeArray(): AgreementCode[] {
    return this.codes.split(',').map((c) => c.trim() as AgreementCode);
  }
}

/**
 * 检查签署状态 DTO
 */
export class CheckSignatureDto {
  @ApiProperty({
    description: '逗号分隔的协议代码',
    example: 'user_service,privacy_policy',
  })
  @IsString()
  codes: string;

  @ApiPropertyOptional({
    description: '签署场景类型',
    enum: SignatureType,
    example: 'registration',
  })
  @IsOptional()
  @IsEnum(SignatureType)
  signatureType?: SignatureType;

  @ApiPropertyOptional({
    description: '关联订单ID（付费场景）',
  })
  @IsOptional()
  @IsString()
  orderId?: string;

  getCodeArray(): AgreementCode[] {
    return this.codes.split(',').map((c) => c.trim() as AgreementCode);
  }
}
