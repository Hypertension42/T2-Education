import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsEmail, IsEnum } from 'class-validator';
import { CodePurpose } from '../entities/mail-verification-code.entity';

/**
 * 发送邮箱验证码 DTO
 */
export class SendMailCodeDto {
  @ApiProperty({
    description: '邮箱地址',
    example: 'user@example.com',
  })
  @IsString()
  @IsEmail({}, { message: '邮箱格式不正确' })
  email: string;

  @ApiProperty({
    description: '验证码用途',
    enum: CodePurpose,
    example: CodePurpose.RESET_PASSWORD,
  })
  @IsEnum(CodePurpose, { message: '验证码用途不正确' })
  purpose: CodePurpose;
}
