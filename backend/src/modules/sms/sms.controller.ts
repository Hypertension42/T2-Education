import {
  Controller,
  Post,
  Body,
  Req,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import type { Request } from 'express';
import { SmsVerificationService } from './sms-verification.service';
import { SendCodeDto, VerifyCodeDto } from './dto';

/**
 * 短信验证码控制器
 * 提供发送和验证验证码的 HTTP 接口
 */
@ApiTags('短信验证码')
@Controller('sms')
export class SmsController {
  constructor(
    private readonly smsVerificationService: SmsVerificationService,
  ) {}

  /**
   * 发送验证码
   * POST /sms/send-code
   */
  @Post('send-code')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: '发送短信验证码',
    description: '向指定手机号发送验证码，支持登录、注册、重置密码等场景',
  })
  @ApiResponse({
    status: 200,
    description: '验证码发送成功',
    schema: {
      example: {
        success: true,
        message: '验证码已发送，请注意查收',
      },
    },
  })
  @ApiResponse({ status: 400, description: '参数错误' })
  @ApiResponse({ status: 429, description: '发送频率超限' })
  async sendCode(
    @Body() dto: SendCodeDto,
    @Req() req: Request,
  ): Promise<{ success: boolean; message: string }> {
    // 获取客户端 IP
    const ipAddress = this.getClientIp(req);

    // 发送验证码
    await this.smsVerificationService.sendCode(
      dto.phone,
      dto.purpose,
      ipAddress,
    );

    return {
      success: true,
      message: '验证码已发送，请注意查收',
    };
  }

  /**
   * 验证验证码（可选接口，主要用于测试）
   * POST /sms/verify-code
   */
  @Post('verify-code')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: '验证短信验证码',
    description:
      '验证手机号和验证码是否匹配（主要用于测试，实际登录时在登录接口中验证）',
  })
  @ApiResponse({
    status: 200,
    description: '验证结果',
    schema: {
      example: {
        success: true,
        valid: true,
        message: '验证码正确',
      },
    },
  })
  @ApiResponse({ status: 400, description: '参数错误' })
  async verifyCode(
    @Body() dto: VerifyCodeDto,
  ): Promise<{ success: boolean; valid: boolean; message: string }> {
    const valid = await this.smsVerificationService.verifyCode(
      dto.phone,
      dto.code,
      dto.purpose,
    );

    return {
      success: true,
      valid,
      message: valid ? '验证码正确' : '验证码错误或已过期',
    };
  }

  /**
   * 获取客户端 IP 地址
   */
  private getClientIp(req: Request): string {
    const forwarded = req.headers['x-forwarded-for'];
    if (forwarded) {
      return (forwarded as string).split(',')[0].trim();
    }
    return req.socket.remoteAddress || '127.0.0.1';
  }
}
