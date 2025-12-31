import {
  IsArray,
  IsEnum,
  IsOptional,
  IsUUID,
  ArrayMinSize,
} from 'class-validator';
import { SignatureType } from '../entities';

/**
 * 签署协议 DTO
 */
export class SignAgreementDto {
  @IsArray()
  @IsUUID('all', { each: true })
  @ArrayMinSize(1)
  agreementIds: string[];

  @IsEnum(SignatureType)
  signatureType: SignatureType;

  @IsOptional()
  @IsUUID()
  relatedOrderId?: string;
}
