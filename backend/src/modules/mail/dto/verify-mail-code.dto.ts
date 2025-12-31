import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsEmail, IsEnum, Matches } from 'class-validator';
import { CodePurpose } from '../entities/mail-verification-code.entity';

/**
 * 验证邮箱验证码 DTO
 */
export class VerifyMailCodeDto {
  @ApiProperty({
    description: '邮箱地址',
    example: 'user@example.com',
  })
  @IsString()
  @IsEmail({}, { message: '邮箱格式不正确' })
  email: string;

  @ApiProperty({
    description: '验证码',
    example: '123456',
  })
  @IsString()
  @Matches(/^\d{6}$/, { message: '验证码必须是6位数字' })
  code: string;

  @ApiProperty({
    description: '验证码用途',
    enum: CodePurpose,
    example: CodePurpose.RESET_PASSWORD,
  })
  @IsEnum(CodePurpose, { message: '验证码用途不正确' })
  purpose: CodePurpose;
}
