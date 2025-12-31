import {
  IsString,
  IsEmail,
  MinLength,
  MaxLength,
  IsArray,
  IsUUID,
  ArrayMinSize,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

/**
 * 用户注册 DTO
 */
export class RegisterDto {
  @ApiProperty({
    description: '用户名',
    example: 'student001',
    minLength: 3,
    maxLength: 50,
  })
  @IsString()
  @MinLength(3)
  @MaxLength(50)
  username: string;

  @ApiProperty({
    description: '邮箱地址',
    example: 'student@example.com',
    maxLength: 100,
  })
  @IsEmail()
  @MaxLength(100)
  email: string;

  @ApiProperty({
    description: '密码',
    example: 'Password123!',
    minLength: 6,
    maxLength: 100,
  })
  @IsString()
  @MinLength(6)
  @MaxLength(100)
  password: string;

  @ApiProperty({
    description: '需要签署的协议ID列表',
    example: ['019aedb6-8c48-717f-97ed-4c0faa1efec2'],
    type: [String],
    minItems: 1,
  })
  @IsArray()
  @IsUUID('all', { each: true })
  @ArrayMinSize(1)
  agreementIds: string[]; // 签署的协议ID列表
}
