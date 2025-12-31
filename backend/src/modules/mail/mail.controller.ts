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
import { MailVerificationService } from './mail-verification.service';
import { SendMailCodeDto, VerifyMailCodeDto } from './dto';

/**
 * 邮件验证码控制器
 * 提供发送和验证邮箱验证码的 HTTP 接口
 */
@ApiTags('邮件验证码')
@Controller('mail')
export class MailController {
  constructor(
    private readonly mailVerificationService: MailVerificationService,
  ) {}

  /**
   * 发送邮箱验证码
   * POST /mail/send-code
   */
  @Post('send-code')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: '发送邮箱验证码',
    description: '向指定邮箱发送验证码，支持登录、注册、重置密码等场景',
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
    @Body() dto: SendMailCodeDto,
    @Req() req: Request,
  ): Promise<{ success: boolean; message: string }> {
    // 获取客户端 IP
    const ipAddress = this.getClientIp(req);

    // 发送验证码
    await this.mailVerificationService.sendCode(
      dto.email,
      dto.purpose,
      ipAddress,
    );

    return {
      success: true,
      message: '验证码已发送，请注意查收',
    };
  }

  /**
   * 验证邮箱验证码（可选接口，主要用于测试）
   * POST /mail/verify-code
   */
  @Post('verify-code')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: '验证邮箱验证码',
    description:
      '验证邮箱和验证码是否匹配（主要用于测试，实际使用时在业务接口中验证）',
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
    @Body() dto: VerifyMailCodeDto,
  ): Promise<{ success: boolean; valid: boolean; message: string }> {
    const valid = await this.mailVerificationService.verifyCode(
      dto.email,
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
