import {
  Controller,
  Post,
  Get,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  ParseUUIDPipe,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
} from '@nestjs/swagger';
import { QuestionsService } from './questions.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators';
import { SubmitAnswerDto } from './dto';

@ApiTags('题目管理')
@Controller('questions')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class QuestionsController {
  constructor(private readonly questionsService: QuestionsService) {}

  /**
   * 提交答案（消耗1积分）
   */
  @Post('submit')
  @ApiOperation({ summary: '提交答案', description: '提交问题答案,消耗1积分' })
  @ApiResponse({ status: 200, description: '提交成功,返回答案结果' })
  @ApiResponse({ status: 400, description: '积分不足或已回答' })
  @ApiResponse({ status: 404, description: '问题不存在' })
  async submitAnswer(
    @CurrentUser('id') userId: string,
    @Body() dto: SubmitAnswerDto,
  ) {
    const result = await this.questionsService.submitAnswer(userId, dto);
    return {
      data: {
        answerId: result.answer.id,
        isCorrect: result.isCorrect,
        correctAnswer: result.correctAnswer,
        explanation: result.answer.question?.explanation,
      },
    };
  }

  /**
   * 获取用户答题历史
   */
  @Get('user/answers')
  @ApiOperation({
    summary: '获取答题历史',
    description: '获取当前用户的答题记录',
  })
  @ApiResponse({ status: 200, description: '获取成功' })
  async getUserAnswers(
    @CurrentUser('id') userId: string,
    @Query('page') page = 1,
    @Query('limit') limit = 20,
  ) {
    const result = await this.questionsService.getUserAnswers(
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

  /**
   * 获取用户错题本
   */
  @Get('user/wrong-questions')
  @ApiOperation({
    summary: '获取错题本',
    description: '获取当前用户的错题记录，支持按科目筛选',
  })
  @ApiResponse({ status: 200, description: '获取成功' })
  async getWrongQuestions(
    @CurrentUser('id') userId: string,
    @Query('page') page = 1,
    @Query('limit') limit = 20,
    @Query('subjectId') subjectId?: string,
    @Query('isMastered') isMastered?: string,
  ) {
    console.log('[Controller] getWrongQuestions called, userId:', userId);
    try {
      const result = await this.questionsService.getWrongQuestions(
        userId,
        +page,
        +limit,
        subjectId,
        isMastered === 'true'
          ? true
          : isMastered === 'false'
            ? false
            : undefined,
      );
      return {
        data: {
          data: result.data,
          total: result.total,
          page: +page,
          limit: +limit,
        },
      };
    } catch (error) {
      console.error('[Controller] getWrongQuestions error:', error);
      throw error;
    }
  }

  /**
   * 获取错题统计
   */
  @Get('user/wrong-questions/stats')
  @ApiOperation({
    summary: '获取错题统计',
    description: '获取用户错题的统计信息',
  })
  @ApiResponse({ status: 200, description: '获取成功' })
  async getWrongQuestionsStats(@CurrentUser('id') userId: string) {
    const stats = await this.questionsService.getWrongQuestionsStats(userId);
    return { data: stats };
  }

  /**
   * 标记错题为已复习（掌握）
   */
  @Patch('user/wrong-questions/:id/review')
  @ApiOperation({
    summary: '标记错题已掌握',
    description: '将错题标记为已复习掌握',
  })
  @ApiResponse({ status: 200, description: '标记成功' })
  @ApiResponse({ status: 404, description: '错题记录不存在' })
  async markWrongQuestionAsReviewed(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const wrongQuestion =
      await this.questionsService.markWrongQuestionAsReviewed(userId, id);
    return { data: wrongQuestion };
  }

  /**
   * 删除错题记录
   */
  @Delete('user/wrong-questions/:id')
  @ApiOperation({ summary: '删除错题记录' })
  @ApiResponse({ status: 200, description: '删除成功' })
  @ApiResponse({ status: 404, description: '错题记录不存在' })
  async deleteWrongQuestion(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    await this.questionsService.deleteWrongQuestion(userId, id);
    return { success: true };
  }

  /**
   * 获取问题详情
   * 注意：此路由必须放在所有具体路由之后，避免 :id 匹配到其他路径
   */
  @Get(':id')
  @ApiOperation({ summary: '获取问题详情' })
  @ApiResponse({ status: 200, description: '获取成功' })
  @ApiResponse({ status: 404, description: '问题不存在' })
  async getQuestion(@Param('id', ParseUUIDPipe) id: string) {
    const question = await this.questionsService.getQuestion(id);
    return { data: question };
  }
}
