import {
  Controller,
  Get,
  Post,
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
  ApiParam,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators';
import { ExamService } from './exam.service';
import {
  CreateExamDto,
  SubmitExamAnswerDto,
  FinishExamDto,
  AddToWrongBookDto,
  QueryExamHistoryDto,
  ReplaceQuestionsDto,
} from './dto';

/**
 * 考试控制器（用户端）
 */
@ApiTags('考试')
@ApiBearerAuth()
@Controller('exam')
@UseGuards(JwtAuthGuard)
export class ExamController {
  constructor(private readonly examService: ExamService) {}

  /**
   * 获取可用科目列表
   */
  @Get('subjects')
  @ApiOperation({
    summary: '获取可用科目列表',
    description: '获取所有启用的科目，用于考试选择',
  })
  @ApiResponse({ status: 200, description: '获取成功' })
  async getAvailableSubjects() {
    const data = await this.examService.getAvailableSubjects();
    return { data };
  }

  /**
   * 获取科目统计信息
   */
  @Get('subjects/:id/stats')
  @ApiOperation({
    summary: '获取科目统计',
    description: '获取科目的题目数量和难度分布',
  })
  @ApiParam({ name: 'id', description: '科目ID' })
  @ApiResponse({ status: 200, description: '获取成功' })
  @ApiResponse({ status: 404, description: '科目不存在' })
  async getSubjectStats(@Param('id', ParseUUIDPipe) id: string) {
    const data = await this.examService.getSubjectStats(id);
    return { data };
  }

  /**
   * 创建考试（开始答题）
   */
  @Post('start')
  @ApiOperation({
    summary: '创建考试',
    description: '根据配置生成试卷并开始考试',
  })
  @ApiResponse({ status: 201, description: '创建成功' })
  @ApiResponse({ status: 400, description: '参数错误或题目不足' })
  @ApiResponse({ status: 404, description: '科目不存在' })
  async createExam(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateExamDto,
  ) {
    try {
      console.log('[ExamController] createExam request:', { userId, dto });
      const data = await this.examService.createExam(userId, dto);
      console.log('[ExamController] createExam success:', data.id);
      return { data };
    } catch (error) {
      console.error('[ExamController] createExam error:', error);
      throw error;
    }
  }

  /**
   * 获取用户进行中的考试（用于恢复未完成的考试）
   */
  @Get('active')
  @ApiOperation({
    summary: '获取进行中的考试',
    description: '获取用户当前未完成的考试，用于恢复答题',
  })
  @ApiResponse({ status: 200, description: '获取成功' })
  async getActiveExam(@CurrentUser('id') userId: string) {
    const data = await this.examService.getActiveExam(userId);
    return { data };
  }

  /**
   * 获取考试详情（答题页面用）
   */
  @Get(':id')
  @ApiOperation({
    summary: '获取考试详情',
    description: '获取考试信息和题目列表',
  })
  @ApiParam({ name: 'id', description: '考试会话ID' })
  @ApiResponse({ status: 200, description: '获取成功' })
  @ApiResponse({ status: 404, description: '考试不存在' })
  async getExamWithQuestions(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const data = await this.examService.getExamWithQuestions(userId, id);
    return { data };
  }

  /**
   * 提交单题答案
   */
  @Post('answer')
  @ApiOperation({
    summary: '提交单题答案',
    description: '在答题过程中提交单道题的答案',
  })
  @ApiResponse({ status: 200, description: '提交成功' })
  @ApiResponse({ status: 400, description: '考试已结束' })
  @ApiResponse({ status: 404, description: '考试或题目不存在' })
  async submitAnswer(
    @CurrentUser('id') userId: string,
    @Body() dto: SubmitExamAnswerDto,
  ) {
    const data = await this.examService.submitAnswer(userId, dto);
    return { data };
  }

  /**
   * 交卷
   */
  @Post('finish')
  @ApiOperation({
    summary: '交卷',
    description: '完成考试并计算成绩',
  })
  @ApiResponse({ status: 200, description: '交卷成功' })
  @ApiResponse({ status: 400, description: '考试已结束' })
  @ApiResponse({ status: 404, description: '考试不存在' })
  async finishExam(
    @CurrentUser('id') userId: string,
    @Body() dto: FinishExamDto,
  ) {
    const data = await this.examService.finishExam(userId, dto);
    return { data };
  }

  /**
   * 获取考试结果
   */
  @Get(':id/result')
  @ApiOperation({
    summary: '获取考试结果',
    description: '获取已完成考试的详细成绩和答题情况',
  })
  @ApiParam({ name: 'id', description: '考试会话ID' })
  @ApiResponse({ status: 200, description: '获取成功' })
  @ApiResponse({ status: 400, description: '考试尚未完成' })
  @ApiResponse({ status: 404, description: '考试不存在' })
  async getExamResult(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const data = await this.examService.getExamResult(userId, id);
    return { data };
  }

  /**
   * 获取题目解析（如果没有则由 AI 生成）
   */
  @Get('question/:questionId/explanation')
  @ApiOperation({
    summary: '获取题目解析',
    description: '获取指定题目的解析，如果没有则由 AI 生成',
  })
  @ApiParam({ name: 'questionId', description: '题目ID' })
  @ApiResponse({ status: 200, description: '获取成功' })
  @ApiResponse({ status: 404, description: '题目不存在' })
  async getQuestionExplanation(
    @CurrentUser('id') userId: string,
    @Param('questionId', ParseUUIDPipe) questionId: string,
  ) {
    const data = await this.examService.getQuestionExplanation(
      userId,
      questionId,
    );
    return { data };
  }

  /**
   * 添加错题到错题本
   */
  @Post('wrong-book')
  @ApiOperation({
    summary: '添加错题到错题本',
    description: '将考试中的错题批量添加到错题本',
  })
  @ApiResponse({ status: 200, description: '添加成功' })
  async addToWrongBook(
    @CurrentUser('id') userId: string,
    @Body() dto: AddToWrongBookDto,
  ) {
    console.log('[addToWrongBook] userId:', userId, 'dto:', dto);
    const data = await this.examService.addToWrongBook(userId, dto);
    return { data };
  }

  /**
   * 获取考试历史
   */
  @Get('history/list')
  @ApiOperation({
    summary: '获取考试历史',
    description: '获取用户的考试记录列表',
  })
  @ApiResponse({ status: 200, description: '获取成功' })
  async getExamHistory(
    @CurrentUser('id') userId: string,
    @Query() dto: QueryExamHistoryDto,
  ) {
    const data = await this.examService.getExamHistory(userId, dto);
    return { data };
  }

  /**
   * 换题
   */
  @Post('replace')
  @ApiOperation({
    summary: '换题',
    description: '替换考试中的指定题目为新题目',
  })
  @ApiResponse({ status: 200, description: '换题成功' })
  @ApiResponse({ status: 400, description: '考试已结束或无可替换题目' })
  @ApiResponse({ status: 404, description: '考试不存在' })
  async replaceQuestions(
    @CurrentUser('id') userId: string,
    @Body() dto: ReplaceQuestionsDto,
  ) {
    const data = await this.examService.replaceQuestions(userId, dto);
    return { data };
  }

  /**
   * 放弃考试
   */
  @Post(':id/abandon')
  @ApiOperation({
    summary: '放弃考试',
    description: '中途放弃正在进行的考试',
  })
  @ApiParam({ name: 'id', description: '考试会话ID' })
  @ApiResponse({ status: 200, description: '操作成功' })
  @ApiResponse({ status: 400, description: '考试已结束' })
  @ApiResponse({ status: 404, description: '考试不存在' })
  async abandonExam(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const data = await this.examService.abandonExam(userId, id);
    return { data };
  }

  /**
   * 获取错题统计
   */
  @Get('wrong-questions/stats')
  @ApiOperation({
    summary: '获取错题统计',
    description: '按科目和难度获取用户错题统计',
  })
  @ApiResponse({ status: 200, description: '获取成功' })
  async getWrongQuestionStats(@CurrentUser('id') userId: string) {
    const data = await this.examService.getWrongQuestionStats(userId);
    return { data };
  }

  /**
   * 从错题本创建考试
   */
  @Post('wrong-questions/exam')
  @ApiOperation({
    summary: '从错题本创建考试',
    description: '从用户的错题本中选题创建考试',
  })
  @ApiResponse({ status: 200, description: '创建成功' })
  @ApiResponse({ status: 400, description: '参数错误或没有符合条件的错题' })
  async createExamFromWrongQuestions(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateExamDto,
  ) {
    const data = await this.examService.createExamFromWrongQuestions(
      userId,
      dto,
    );
    return { data };
  }

  /**
   * 获取用户学习统计
   */
  @Get('stats/learning')
  @ApiOperation({
    summary: '获取学习统计',
    description: '获取用户的学习统计数据，包括答题量、准确率、科目分布等',
  })
  @ApiResponse({ status: 200, description: '获取成功' })
  async getLearningStats(@CurrentUser('id') userId: string) {
    const data = await this.examService.getLearningStats(userId);
    return { data };
  }

  /**
   * 获取用户答题时间分布统计
   */
  @Get('stats/time-distribution')
  @ApiOperation({
    summary: '获取时间分布统计',
    description: '获取用户答题的时间分布，包括每日、每周、每小时的统计',
  })
  @ApiResponse({ status: 200, description: '获取成功' })
  async getTimeDistributionStats(@CurrentUser('id') userId: string) {
    const data = await this.examService.getTimeDistributionStats(userId);
    return { data };
  }
}
