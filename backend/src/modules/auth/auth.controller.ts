import { Controller, Post, Get, Body, Req, UseGuards } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { AuthService, UserResponse } from './auth.service';
import { RegisterDto, LoginDto, PhoneLoginDto, ResetPasswordDto } from './dto';
import { JwtAuthGuard } from './guards';

/**
 * 带用户信息的请求类型
 */
interface AuthenticatedRequest extends Request {
  user: { id: string; username: string };
}

/**
 * 认证控制器
 * 处理用户注册、登录、获取用户信息
 */
@ApiTags('认证')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /**
   * 用户注册
   * POST /auth/register
   */
  @Post('register')
  @ApiOperation({
    summary: '用户注册',
    description: '创建新用户账户并签署协议',
  })
  @ApiResponse({ status: 201, description: '注册成功' })
  @ApiResponse({ status: 400, description: '参数错误或用户名/邮箱已存在' })
  async register(
    @Body() dto: RegisterDto,
    @Req() req: Request,
  ): Promise<{ data: UserResponse }> {
    const ipAddress = req.ip || req.socket.remoteAddress;
    const userAgent = req.headers['user-agent'];

    const user = await this.authService.register(dto, ipAddress, userAgent);
    return { data: user };
  }

  /**
   * 用户登录
   * POST /auth/login
   */
  @Post('login')
  @ApiOperation({ summary: '用户登录', description: '使用用户名和密码登录' })
  @ApiResponse({ status: 200, description: '登录成功,返回访问令牌和用户信息' })
  @ApiResponse({ status: 401, description: '用户名或密码错误' })
  async login(@Body() dto: LoginDto) {
    const result = await this.authService.login(dto);
    return { data: result };
  }

  /**
   * 手机号验证码登录
   * POST /auth/phone/login
   */
  @Post('phone/login')
  @ApiOperation({
    summary: '手机号验证码登录',
    description: '使用手机号和验证码登录，未注册用户自动创建账户',
  })
  @ApiResponse({
    status: 200,
    description: '登录成功，返回访问令牌和用户信息',
  })
  @ApiResponse({ status: 401, description: '验证码错误或已过期' })
  @ApiResponse({ status: 400, description: '参数错误' })
  async loginWithPhone(@Body() dto: PhoneLoginDto) {
    const result = await this.authService.loginWithPhone(dto);
    return { data: result };
  }

  /**
   * 获取当前用户信息
   * GET /auth/profile
   */
  @Get('profile')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '获取当前用户信息',
    description: '获取已登录用户的详细信息',
  })
  @ApiResponse({ status: 200, description: '获取成功' })
  @ApiResponse({ status: 401, description: '未登录或令牌无效' })
  async getProfile(
    @Req() req: AuthenticatedRequest,
  ): Promise<{ data: UserResponse }> {
    const user = await this.authService.getProfile(req.user.id);
    return { data: user };
  }

  /**
   * 用户登出
   * POST /auth/logout
   * 注：JWT 无状态，服务端不存储 token，登出由客户端删除 token 实现
   * 此接口仅为语义完整性提供，可用于后续扩展（如 token 黑名单）
   */
  @Post('logout')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '用户登出',
    description: '退出登录(客户端删除令牌)',
  })
  @ApiResponse({ status: 200, description: '登出成功' })
  @ApiResponse({ status: 401, description: '未登录' })
  logout(): { success: boolean; message: string } {
    // JWT 无状态，登出由客户端删除 token 实现
    // 此处可扩展：记录登出日志、token 黑名单等
    return { success: true, message: '登出成功' };
  }

  /**
   * 重置密码
   * POST /auth/reset-password
   */
  @Post('reset-password')
  @ApiOperation({
    summary: '重置密码',
    description: '通过手机号验证码重置密码，用于忘记密码场景',
  })
  @ApiResponse({
    status: 200,
    description: '密码重置成功',
    schema: {
      example: {
        success: true,
        message: '密码重置成功，请使用新密码登录',
      },
    },
  })
  @ApiResponse({ status: 401, description: '验证码错误或已过期' })
  @ApiResponse({ status: 400, description: '参数错误' })
  async resetPassword(
    @Body() dto: ResetPasswordDto,
  ): Promise<{ success: boolean; message: string }> {
    return await this.authService.resetPassword(dto);
  }
}
