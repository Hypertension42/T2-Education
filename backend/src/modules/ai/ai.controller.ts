import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
} from '@nestjs/swagger';
import { AiService } from './ai.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators';
import { RequestEvaluationDto } from './dto';

@ApiTags('AI 评估')
@Controller('ai')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class AiController {
  constructor(private readonly aiService: AiService) {}

  /**
   * 获取评估费用和预检查
   */
  @Get('evaluate/check')
  @ApiOperation({ summary: '检查是否可以进行 AI 评估' })
  @ApiResponse({ status: 200, description: '返回评估可行性和费用信息' })
  async checkEvaluation(@CurrentUser('id') userId: string) {
    const result = await this.aiService.canRequestEvaluation(userId);
    return {
      data: {
        ...result,
        cost: this.aiService.getEvaluationCost(),
      },
    };
  }

  /**
   * 请求 AI 评估（消耗 50 积分）
   */
  @Post('evaluate')
  @ApiOperation({ summary: '请求 AI 智能学习评估' })
  @ApiResponse({ status: 201, description: '评估请求已创建' })
  @ApiResponse({ status: 400, description: '积分不足或数据不足' })
  async requestEvaluation(
    @CurrentUser('id') userId: string,
    @Body() dto: RequestEvaluationDto,
  ) {
    const evaluation = await this.aiService.requestEvaluation(userId, dto);
    return {
      data: {
        evaluationId: evaluation.id,
        status: evaluation.status,
        pointsCost: evaluation.pointsCost,
        message: '评估请求已提交，AI 正在分析您的学习数据...',
      },
    };
  }

  /**
   * 获取评估详情
   */
  @Get('evaluations/:id')
  @ApiOperation({ summary: '获取评估报告详情' })
  @ApiResponse({ status: 200, description: '返回评估详情' })
  @ApiResponse({ status: 404, description: '评估记录不存在' })
  async getEvaluation(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
  ) {
    const evaluation = await this.aiService.getEvaluation(id, userId);
    return { data: evaluation };
  }

  /**
   * 获取用户的评估历史
   */
  @Get('evaluations')
  @ApiOperation({ summary: '获取评估历史列表' })
  @ApiResponse({ status: 200, description: '返回评估历史' })
  async getUserEvaluations(
    @CurrentUser('id') userId: string,
    @Query('page') page = 1,
    @Query('limit') limit = 20,
  ) {
    const result = await this.aiService.getUserEvaluations(
      userId,
      +page,
      +limit,
    );
    return {
      data: {
        list: result.data,
        total: result.total,
        page: +page,
        limit: +limit,
      },
    };
  }

  /**
   * 获取最近一次评估
   */
  @Get('evaluate/latest')
  @ApiOperation({ summary: '获取最近一次评估' })
  @ApiResponse({ status: 200, description: '返回最近评估' })
  async getLatestEvaluation(@CurrentUser('id') userId: string) {
    const result = await this.aiService.getUserEvaluations(userId, 1, 1);
    return {
      data: result.data[0] || null,
    };
  }
}
