import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import type { Request } from 'express';
import { AgreementsService } from './agreements.service';
import {
  SignAgreementDto,
  QueryActiveAgreementsDto,
  CheckSignatureDto,
} from './dto';
import { JwtAuthGuard } from '../auth/guards';

/**
 * 带用户信息的请求类型（JWT 认证后）
 */
interface AuthenticatedRequest extends Request {
  user: { id: string; username: string };
}

/**
 * 协议控制器（用户端）
 * 处理协议查看、签署、状态检查
 */
@ApiTags('协议')
@Controller('agreements')
export class AgreementsController {
  constructor(private readonly agreementsService: AgreementsService) {}

  /**
   * 获取指定协议的当前生效版本
   * GET /agreements/active?codes=user_service,privacy_policy
   */
  @Get('active')
  @ApiOperation({ summary: '获取生效协议' })
  async getActiveAgreements(@Query() query: QueryActiveAgreementsDto) {
    const codes = query.getCodeArray();
    const agreements = await this.agreementsService.getActiveAgreements(codes);
    return { data: agreements };
  }

  /**
   * 签署协议（付费场景）
   * 注册场景的签署在 AuthController.register 中处理
   * POST /agreements/sign
   */
  @Post('sign')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '签署协议' })
  async signAgreements(
    @Body() dto: SignAgreementDto,
    @Req() req: AuthenticatedRequest,
  ) {
    const ipAddress = req.ip || req.socket.remoteAddress;
    const userAgent = req.headers['user-agent'];

    const signedCount = await this.agreementsService.signAgreements(
      req.user.id,
      dto,
      ipAddress,
      userAgent,
    );

    return { success: true, signedCount };
  }

  /**
   * 检查用户是否已签署最新版本协议
   * GET /agreements/check?codes=user_service,privacy_policy
   */
  @Get('check')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '检查签署状态' })
  async checkSignatureStatus(
    @Query() query: CheckSignatureDto,
    @Req() req: AuthenticatedRequest,
  ) {
    const codes = query.getCodeArray();
    const result = await this.agreementsService.checkSignatureStatus(
      req.user.id,
      codes,
      query.signatureType,
      query.orderId,
    );

    return result;
  }
}
