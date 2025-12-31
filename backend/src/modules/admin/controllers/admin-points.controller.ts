import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  ParseUUIDPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
} from '@nestjs/swagger';
import { Admin } from '../../auth/decorators';
import { AdminPointsService } from '../services/admin-points.service';
import {
  GiftPointsDto,
  DeductPointsDto,
  UserPointsInfoDto,
} from '../dto/admin-points.dto';

/**
 * 管理员积分管理控制器
 */
@ApiTags('管理员-积分管理')
@ApiBearerAuth()
@Controller('admin/points')
@Admin()
export class AdminPointsController {
  constructor(private readonly adminPointsService: AdminPointsService) {}

  /**
   * 赠送积分
   */
  @Post('gift')
  @ApiOperation({ summary: '赠送积分给用户' })
  @ApiResponse({
    status: 200,
    description: '赠送成功',
    type: UserPointsInfoDto,
  })
  @ApiResponse({ status: 404, description: '用户不存在' })
  async giftPoints(@Body() dto: GiftPointsDto) {
    const result = await this.adminPointsService.giftPoints(dto);
    return {
      message: `成功赠送 ${dto.amount} 积分`,
      data: result,
    };
  }

  /**
   * 扣除积分
   */
  @Post('deduct')
  @ApiOperation({ summary: '扣除用户积分' })
  @ApiResponse({
    status: 200,
    description: '扣除成功',
    type: UserPointsInfoDto,
  })
  @ApiResponse({ status: 400, description: '积分不足' })
  @ApiResponse({ status: 404, description: '用户不存在' })
  async deductPoints(@Body() dto: DeductPointsDto) {
    const result = await this.adminPointsService.deductPoints(dto);
    return {
      message: `成功扣除 ${dto.amount} 积分`,
      data: result,
    };
  }

  /**
   * 查询用户积分
   */
  @Get('user/:userId')
  @ApiOperation({ summary: '查询用户积分信息' })
  @ApiResponse({
    status: 200,
    description: '查询成功',
    type: UserPointsInfoDto,
  })
  @ApiResponse({ status: 404, description: '用户不存在' })
  async getUserPoints(@Param('userId', ParseUUIDPipe) userId: string) {
    const result = await this.adminPointsService.getUserPoints(userId);
    return { data: result };
  }
}
