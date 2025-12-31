import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches, IsEnum } from 'class-validator';
import { CodePurpose } from '../entities/sms-verification-code.entity';

/**
 * 发送验证码 DTO
 */
export class SendCodeDto {
  @ApiProperty({
    description: '手机号',
    example: '13800138000',
  })
  @IsString()
  @Matches(/^1[3-9]\d{9}$/, { message: '手机号格式不正确' })
  phone: string;

  @ApiProperty({
    description: '验证码用途',
    enum: CodePurpose,
    example: CodePurpose.LOGIN,
  })
  @IsEnum(CodePurpose, { message: '验证码用途不正确' })
  purpose: CodePurpose;
}
