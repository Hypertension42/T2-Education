import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  Matches,
  Length,
  MinLength,
  IsOptional,
  IsEmail,
  ValidateIf,
} from 'class-validator';

/**
 * 重置密码 DTO
 * 支持通过手机号或邮箱重置密码
 */
export class ResetPasswordDto {
  @ApiProperty({
    description: '手机号（与邮箱二选一）',
    example: '13800138000',
    required: false,
  })
  @IsOptional()
  @IsString()
  @Matches(/^1[3-9]\d{9}$/, { message: '手机号格式不正确' })
  @ValidateIf((o: ResetPasswordDto) => !o.email)
  phone?: string;

  @ApiProperty({
    description: '邮箱地址（与手机号二选一）',
    example: 'user@example.com',
    required: false,
  })
  @IsOptional()
  @IsString()
  @IsEmail({}, { message: '邮箱格式不正确' })
  @ValidateIf((o: ResetPasswordDto) => !o.phone)
  email?: string;

  @ApiProperty({
    description: '验证码',
    example: '123456',
  })
  @IsString()
  @Length(6, 6, { message: '验证码必须是6位数字' })
  @Matches(/^\d{6}$/, { message: '验证码必须是6位数字' })
  code: string;

  @ApiProperty({
    description: '新密码',
    example: 'NewPassword123',
  })
  @IsString()
  @MinLength(6, { message: '密码长度至少为6位' })
  newPassword: string;
}
