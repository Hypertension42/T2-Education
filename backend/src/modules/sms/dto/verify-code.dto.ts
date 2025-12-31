import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches, Length, IsEnum } from 'class-validator';
import { CodePurpose } from '../entities/sms-verification-code.entity';

/**
 * 验证验证码 DTO
 */
export class VerifyCodeDto {
  @ApiProperty({
    description: '手机号',
    example: '13800138000',
  })
  @IsString()
  @Matches(/^1[3-9]\d{9}$/, { message: '手机号格式不正确' })
  phone: string;

  @ApiProperty({
    description: '验证码',
    example: '123456',
  })
  @IsString()
  @Length(6, 6, { message: '验证码必须是6位数字' })
  @Matches(/^\d{6}$/, { message: '验证码必须是6位数字' })
  code: string;

  @ApiProperty({
    description: '验证码用途',
    enum: CodePurpose,
    example: CodePurpose.LOGIN,
  })
  @IsEnum(CodePurpose, { message: '验证码用途不正确' })
  purpose: CodePurpose;
}
