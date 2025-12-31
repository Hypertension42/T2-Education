import { IsString, IsOptional, MaxLength, MinLength } from 'class-validator';

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  fullName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  avatar?: string;
}

export class ChangePasswordDto {
  @IsString()
  @MinLength(1, { message: '请输入当前密码' })
  currentPassword: string;

  @IsString()
  @MinLength(6, { message: '新密码至少6个字符' })
  @MaxLength(50, { message: '新密码最多50个字符' })
  newPassword: string;
}
