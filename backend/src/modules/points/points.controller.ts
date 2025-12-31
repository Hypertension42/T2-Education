import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { PointsService } from './points.service';

/**
 * 积分控制器
 */
@ApiTags('积分')
@Controller('points')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class PointsController {
  constructor(private readonly pointsService: PointsService) {}

  /**
   * 获取当前用户积分账户
   */
  @Get('account')
  @ApiOperation({ summary: '获取当前用户积分账户' })
  @ApiResponse({ status: 200, description: '成功返回积分账户信息' })
  @ApiResponse({ status: 401, description: '未授权' })
  async getAccount(@CurrentUser('id') userId: string) {
    const account = await this.pointsService.getAccount(userId);
    return {
      data: account,
    };
  }

  /**
   * 获取积分交易记录
   */
  @Get('transactions')
  @ApiOperation({ summary: '获取积分交易记录' })
  @ApiResponse({ status: 200, description: '成功返回交易记录列表' })
  @ApiResponse({ status: 401, description: '未授权' })
  async getTransactions(
    @CurrentUser('id') userId: string,
    @Query('page') page = 1,
    @Query('limit') limit = 20,
  ) {
    const result = await this.pointsService.getTransactions(
      userId,
      +page,
      +limit,
    );
    return {
      data: {
        data: result.data,
        total: result.total,
        page: +page,
        limit: +limit,
      },
    };
  }
}
