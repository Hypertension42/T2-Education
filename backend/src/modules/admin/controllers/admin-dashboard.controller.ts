import { Controller, Get, UseGuards } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../../auth/guards/admin.guard';
import { AdminDashboardService } from '../services/admin-dashboard.service';

@ApiTags('管理员 - 仪表盘')
@Controller('admin/dashboard')
@UseGuards(JwtAuthGuard, AdminGuard)
@ApiBearerAuth()
export class AdminDashboardController {
  constructor(private readonly dashboardService: AdminDashboardService) {}

  /**
   * 获取仪表盘统计数据
   */
  @Get('stats')
  @ApiOperation({ summary: '获取仪表盘统计数据' })
  @ApiResponse({ status: 200, description: '返回统计数据' })
  async getStats() {
    const stats = await this.dashboardService.getDashboardStats();
    return { data: stats };
  }

  /**
   * 获取最近活动
   */
  @Get('activity')
  @ApiOperation({ summary: '获取最近活动' })
  @ApiResponse({ status: 200, description: '返回最近活动' })
  async getRecentActivity() {
    const activity = await this.dashboardService.getRecentActivity();
    return { data: activity };
  }
}
