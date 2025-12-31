import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, In } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import {
  AiEvaluation,
  EvaluationStatus,
  EvaluationReport,
  LearningOverview,
  SubjectAnalysis,
  DifficultyAnalysis,
  WrongQuestionAnalysis,
  TimeDistributionAnalysis,
} from './entities/ai-evaluation.entity';
import {
  ExamSession,
  ExamSessionStatus,
} from '../exam/entities/exam-session.entity';
import { ExamAnswer } from '../exam/entities/exam-answer.entity';
import { WrongQuestion } from '../questions/entities/wrong-question.entity';
import { Question } from '../questions/entities/question.entity';
import { Subject } from '../questions/entities/subject.entity';
import { PointsService } from '../points/points.service';
import { TransactionType } from '../points/entities/points-transaction.entity';
import { RequestEvaluationDto } from './dto';

// 积分消耗常量
const EVALUATION_POINTS_COST = 50;

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private readonly apiKey: string;
  private readonly baseUrl = 'https://api.siliconflow.cn/v1';
  private readonly llmModel = 'Qwen/Qwen2.5-7B-Instruct';

  constructor(
    @InjectRepository(AiEvaluation)
    private readonly aiEvaluationRepository: Repository<AiEvaluation>,
    @InjectRepository(ExamSession)
    private readonly examSessionRepository: Repository<ExamSession>,
    @InjectRepository(ExamAnswer)
    private readonly examAnswerRepository: Repository<ExamAnswer>,
    @InjectRepository(WrongQuestion)
    private readonly wrongQuestionRepository: Repository<WrongQuestion>,
    @InjectRepository(Question)
    private readonly questionRepository: Repository<Question>,
    @InjectRepository(Subject)
    private readonly subjectRepository: Repository<Subject>,
    private readonly pointsService: PointsService,
    private readonly dataSource: DataSource,
    private readonly configService: ConfigService,
  ) {
    this.apiKey = this.configService.get<string>('SILICONFLOW_API_KEY') || '';
    if (!this.apiKey) {
      this.logger.warn('SILICONFLOW_API_KEY 未配置，AI 评估功能将使用模拟分析');
    }
  }

  /**
   * 获取评估费用
   */
  getEvaluationCost(): number {
    return EVALUATION_POINTS_COST;
  }

  /**
   * 检查用户是否可以进行评估（预检查）
   */
  async canRequestEvaluation(userId: string): Promise<{
    canRequest: boolean;
    reason?: string;
    currentBalance?: number;
    requiredPoints: number;
    hasEnoughData: boolean;
    examCount: number;
  }> {
    const requiredPoints = EVALUATION_POINTS_COST;

    // 检查答题记录
    const examCount = await this.examSessionRepository.count({
      where: { userId, status: ExamSessionStatus.COMPLETED },
    });

    if (examCount === 0) {
      return {
        canRequest: false,
        reason: '您还没有完成任何考试，请先答题后再进行 AI 评估',
        requiredPoints,
        hasEnoughData: false,
        examCount: 0,
      };
    }

    // 检查是否有进行中的评估
    const pendingEvaluation = await this.aiEvaluationRepository.findOne({
      where: {
        userId,
        status: In([EvaluationStatus.PENDING, EvaluationStatus.PROCESSING]),
      },
    });

    if (pendingEvaluation) {
      return {
        canRequest: false,
        reason: '您有正在进行的评估，请稍后再试',
        requiredPoints,
        hasEnoughData: true,
        examCount,
      };
    }

    // 检查积分余额
    const account = await this.pointsService.getAccount(userId);
    if (account.balance < requiredPoints) {
      return {
        canRequest: false,
        reason: `积分不足，当前余额 ${account.balance} 积分，评估需要 ${requiredPoints} 积分`,
        currentBalance: account.balance,
        requiredPoints,
        hasEnoughData: true,
        examCount,
      };
    }

    return {
      canRequest: true,
      currentBalance: account.balance,
      requiredPoints,
      hasEnoughData: true,
      examCount,
    };
  }

  /**
   * 请求 AI 评估（消耗 50 积分）
   */
  async requestEvaluation(
    userId: string,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    _dto: RequestEvaluationDto,
  ): Promise<AiEvaluation> {
    // 预检查
    const checkResult = await this.canRequestEvaluation(userId);
    if (!checkResult.canRequest) {
      throw new BadRequestException(checkResult.reason);
    }

    return this.dataSource.transaction(async (manager) => {
      // 扣除积分
      await this.pointsService.deduct(
        userId,
        EVALUATION_POINTS_COST,
        TransactionType.AI_EVALUATION,
        undefined,
        'AI 智能学习评估',
      );

      // 创建评估记录
      const evaluation = manager.create(AiEvaluation, {
        userId,
        status: EvaluationStatus.PENDING,
        pointsCost: EVALUATION_POINTS_COST,
        weakPoints: null,
        suggestions: null,
        reportData: null,
        snapshotData: {
          totalExams: checkResult.examCount,
          totalQuestions: 0,
          accuracy: 0,
        },
        completedAt: null,
      });
      await manager.save(AiEvaluation, evaluation);

      // 异步处理评估
      void this.processEvaluationAsync(evaluation.id, userId);

      return evaluation;
    });
  }

  /**
   * 异步处理评估
   */
  private async processEvaluationAsync(
    evaluationId: string,
    userId: string,
  ): Promise<void> {
    try {
      // 更新状态为处理中
      await this.aiEvaluationRepository.update(evaluationId, {
        status: EvaluationStatus.PROCESSING,
      });

      this.logger.log(`开始处理 AI 评估: ${evaluationId}`);

      // 1. 收集学习数据
      const learningData = await this.collectLearningData(userId);

      // 2. 调用 AI 生成分析报告
      const aiAnalysis = await this.generateAiAnalysis(learningData);

      // 3. 构建完整报告
      const report: EvaluationReport = {
        ...learningData,
        ...aiAnalysis,
      };

      // 4. 更新评估结果
      await this.aiEvaluationRepository.update(evaluationId, {
        status: EvaluationStatus.COMPLETED,
        weakPoints: {
          weakSubjects: report.weaknessAreas,
          strengthSubjects: report.strengthAreas,
        },
        suggestions: report.improvementSuggestions.join('\n'),
        reportData: report,
        snapshotData: {
          totalExams: report.learningOverview.totalExams,
          totalQuestions: report.learningOverview.totalQuestions,
          accuracy: report.learningOverview.accuracy,
        },
        completedAt: new Date(),
      });

      this.logger.log(`AI 评估完成: ${evaluationId}`);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      this.logger.error(`AI 评估失败: ${evaluationId}`, errorMessage);

      await this.aiEvaluationRepository.update(evaluationId, {
        status: EvaluationStatus.FAILED,
        errorMessage: errorMessage,
      });
    }
  }

  /**
   * 收集用户学习数据
   */
  private async collectLearningData(userId: string): Promise<{
    learningOverview: LearningOverview;
    subjectAnalysis: SubjectAnalysis[];
    difficultyAnalysis: DifficultyAnalysis[];
    wrongQuestionAnalysis: WrongQuestionAnalysis;
    timeDistribution: TimeDistributionAnalysis;
  }> {
    // 获取学习概况
    const learningOverview = await this.getLearningOverview(userId);

    // 获取科目分析
    const subjectAnalysis = await this.getSubjectAnalysis(userId);

    // 获取难度分析
    const difficultyAnalysis = await this.getDifficultyAnalysis(userId);

    // 获取错题分析
    const wrongQuestionAnalysis = await this.getWrongQuestionAnalysis(userId);

    // 获取时间分布
    const timeDistribution = await this.getTimeDistribution(userId);

    return {
      learningOverview,
      subjectAnalysis,
      difficultyAnalysis,
      wrongQuestionAnalysis,
      timeDistribution,
    };
  }

  /**
   * 获取学习概况
   */
  private async getLearningOverview(userId: string): Promise<LearningOverview> {
    const totalExams = await this.examSessionRepository.count({
      where: { userId, status: ExamSessionStatus.COMPLETED },
    });

    const totalAnswers = await this.examAnswerRepository
      .createQueryBuilder('ea')
      .leftJoin('ea.examSession', 'es')
      .where('es.userId = :userId', { userId })
      .andWhere('es.status = :status', { status: ExamSessionStatus.COMPLETED })
      .getCount();

    const correctAnswers = await this.examAnswerRepository
      .createQueryBuilder('ea')
      .leftJoin('ea.examSession', 'es')
      .where('es.userId = :userId', { userId })
      .andWhere('es.status = :status', { status: ExamSessionStatus.COMPLETED })
      .andWhere('ea.isCorrect = true')
      .getCount();

    const timeResult = await this.examSessionRepository
      .createQueryBuilder('es')
      .select('COALESCE(SUM(es.timeSpent), 0)', 'total')
      .where('es.userId = :userId', { userId })
      .andWhere('es.status = :status', { status: ExamSessionStatus.COMPLETED })
      .getRawOne<{ total: string }>();

    const totalTimeSpent = parseInt(timeResult?.total || '0', 10);

    // 计算学习天数
    const studyDaysResult = await this.examSessionRepository
      .createQueryBuilder('es')
      .select('COUNT(DISTINCT DATE(es.completedAt))', 'days')
      .where('es.userId = :userId', { userId })
      .andWhere('es.status = :status', { status: ExamSessionStatus.COMPLETED })
      .getRawOne<{ days: string }>();

    return {
      totalExams,
      totalQuestions: totalAnswers,
      correctQuestions: correctAnswers,
      accuracy:
        totalAnswers > 0
          ? Math.round((correctAnswers / totalAnswers) * 100)
          : 0,
      totalTimeSpent,
      avgTimePerQuestion:
        totalAnswers > 0 ? Math.round(totalTimeSpent / totalAnswers) : 0,
      studyDays: parseInt(studyDaysResult?.days || '0', 10),
    };
  }

  /**
   * 获取科目分析
   */
  private async getSubjectAnalysis(userId: string): Promise<SubjectAnalysis[]> {
    const results = await this.examAnswerRepository
      .createQueryBuilder('ea')
      .leftJoin('ea.examSession', 'es')
      .leftJoin('ea.question', 'q')
      .leftJoin('q.subject', 's')
      .select('s.id', 'subjectId')
      .addSelect('s.name', 'subjectName')
      .addSelect('COUNT(*)', 'totalQuestions')
      .addSelect(
        'SUM(CASE WHEN ea.isCorrect = true THEN 1 ELSE 0 END)',
        'correctCount',
      )
      .addSelect(
        'SUM(CASE WHEN ea.isCorrect = false THEN 1 ELSE 0 END)',
        'wrongCount',
      )
      .addSelect('COALESCE(AVG(ea.timeSpent), 0)', 'avgTime')
      .where('es.userId = :userId', { userId })
      .andWhere('es.status = :status', { status: ExamSessionStatus.COMPLETED })
      .andWhere('s.id IS NOT NULL')
      .groupBy('s.id')
      .addGroupBy('s.name')
      .getRawMany<{
        subjectId: string;
        subjectName: string;
        totalQuestions: string;
        correctCount: string;
        wrongCount: string;
        avgTime: string;
      }>();

    return results.map((r) => {
      const total = parseInt(r.totalQuestions, 10);
      const correct = parseInt(r.correctCount, 10);
      const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;

      return {
        subjectId: r.subjectId,
        subjectName: r.subjectName,
        totalQuestions: total,
        correctCount: correct,
        wrongCount: parseInt(r.wrongCount, 10),
        accuracy,
        avgTimePerQuestion: Math.round(parseFloat(r.avgTime) || 0),
        masteryLevel: this.getMasteryLevel(accuracy),
      };
    });
  }

  /**
   * 根据正确率获取掌握程度
   */
  private getMasteryLevel(
    accuracy: number,
  ): 'excellent' | 'good' | 'average' | 'weak' | 'critical' {
    if (accuracy >= 90) return 'excellent';
    if (accuracy >= 75) return 'good';
    if (accuracy >= 60) return 'average';
    if (accuracy >= 40) return 'weak';
    return 'critical';
  }

  /**
   * 获取难度分析
   */
  private async getDifficultyAnalysis(
    userId: string,
  ): Promise<DifficultyAnalysis[]> {
    const results = await this.examAnswerRepository
      .createQueryBuilder('ea')
      .leftJoin('ea.examSession', 'es')
      .leftJoin('ea.question', 'q')
      .select('q.difficulty', 'difficulty')
      .addSelect('COUNT(*)', 'totalQuestions')
      .addSelect(
        'SUM(CASE WHEN ea.isCorrect = true THEN 1 ELSE 0 END)',
        'correctCount',
      )
      .addSelect('COALESCE(AVG(ea.timeSpent), 0)', 'avgTime')
      .where('es.userId = :userId', { userId })
      .andWhere('es.status = :status', { status: ExamSessionStatus.COMPLETED })
      .groupBy('q.difficulty')
      .getRawMany<{
        difficulty: string;
        totalQuestions: string;
        correctCount: string;
        avgTime: string;
      }>();

    return results.map((r) => {
      const total = parseInt(r.totalQuestions, 10);
      const correct = parseInt(r.correctCount, 10);

      return {
        difficulty: r.difficulty,
        totalQuestions: total,
        correctCount: correct,
        accuracy: total > 0 ? Math.round((correct / total) * 100) : 0,
        avgTime: Math.round(parseFloat(r.avgTime) || 0),
      };
    });
  }

  /**
   * 获取错题分析
   */
  private async getWrongQuestionAnalysis(
    userId: string,
  ): Promise<WrongQuestionAnalysis> {
    // 获取未掌握的错题总数
    const totalWrongCount = await this.wrongQuestionRepository.count({
      where: { userId, isMastered: false },
    });

    // 按科目统计错题
    const wrongBySubject = await this.wrongQuestionRepository
      .createQueryBuilder('wq')
      .leftJoin('wq.question', 'q')
      .leftJoin('q.subject', 's')
      .select('s.id', 'subjectId')
      .addSelect('s.name', 'subjectName')
      .addSelect('COUNT(*)', 'wrongCount')
      .where('wq.userId = :userId', { userId })
      .andWhere('wq.isMastered = false')
      .andWhere('s.id IS NOT NULL')
      .groupBy('s.id')
      .addGroupBy('s.name')
      .orderBy('COUNT(*)', 'DESC')
      .limit(5)
      .getRawMany<{
        subjectId: string;
        subjectName: string;
        wrongCount: string;
      }>();

    // 按难度统计错题
    const wrongByDifficulty = await this.wrongQuestionRepository
      .createQueryBuilder('wq')
      .leftJoin('wq.question', 'q')
      .select('q.difficulty', 'difficulty')
      .addSelect('COUNT(*)', 'wrongCount')
      .where('wq.userId = :userId', { userId })
      .andWhere('wq.isMastered = false')
      .groupBy('q.difficulty')
      .getRawMany<{
        difficulty: string;
        wrongCount: string;
      }>();

    return {
      totalWrongCount,
      frequentWrongSubjects: wrongBySubject.map((r) => ({
        subjectId: r.subjectId,
        subjectName: r.subjectName,
        wrongCount: parseInt(r.wrongCount, 10),
      })),
      frequentWrongDifficulty: wrongByDifficulty.map((r) => ({
        difficulty: r.difficulty,
        wrongCount: parseInt(r.wrongCount, 10),
      })),
    };
  }

  /**
   * 获取时间分布分析
   */
  private async getTimeDistribution(
    userId: string,
  ): Promise<TimeDistributionAnalysis> {
    // 按小时统计
    const hourlyStats = await this.examSessionRepository
      .createQueryBuilder('es')
      .select('EXTRACT(HOUR FROM es.startedAt)', 'hour')
      .addSelect('COUNT(*)', 'count')
      .where('es.userId = :userId', { userId })
      .andWhere('es.status = :status', { status: ExamSessionStatus.COMPLETED })
      .groupBy('EXTRACT(HOUR FROM es.startedAt)')
      .orderBy('count', 'DESC')
      .limit(3)
      .getRawMany<{ hour: string; count: string }>();

    // 按星期统计
    const weeklyStats = await this.examSessionRepository
      .createQueryBuilder('es')
      .select('EXTRACT(DOW FROM es.startedAt)', 'dayOfWeek')
      .addSelect('COUNT(*)', 'count')
      .addSelect('COALESCE(SUM(es.timeSpent), 0)', 'totalTime')
      .where('es.userId = :userId', { userId })
      .andWhere('es.status = :status', { status: ExamSessionStatus.COMPLETED })
      .groupBy('EXTRACT(DOW FROM es.startedAt)')
      .getRawMany<{ dayOfWeek: string; count: string; totalTime: string }>();

    // 按难度统计平均用时
    const avgTimeByDifficulty = await this.examAnswerRepository
      .createQueryBuilder('ea')
      .leftJoin('ea.examSession', 'es')
      .leftJoin('ea.question', 'q')
      .select('q.difficulty', 'difficulty')
      .addSelect('AVG(ea.timeSpent)', 'avgTime')
      .where('es.userId = :userId', { userId })
      .andWhere('es.status = :status', { status: ExamSessionStatus.COMPLETED })
      .andWhere('ea.timeSpent > 0')
      .groupBy('q.difficulty')
      .getRawMany<{ difficulty: string; avgTime: string }>();

    return {
      preferredStudyHours: hourlyStats.map((h) => parseInt(h.hour, 10)),
      avgTimeByDifficulty: avgTimeByDifficulty.map((a) => ({
        difficulty: a.difficulty,
        avgTime: Math.round(parseFloat(a.avgTime) || 0),
      })),
      weeklyPattern: weeklyStats.map((w) => ({
        dayOfWeek: parseInt(w.dayOfWeek, 10),
        count: parseInt(w.count, 10),
        totalTime: parseInt(w.totalTime, 10),
      })),
    };
  }

  /**
   * 调用 AI 生成分析报告
   */
  private async generateAiAnalysis(learningData: {
    learningOverview: LearningOverview;
    subjectAnalysis: SubjectAnalysis[];
    difficultyAnalysis: DifficultyAnalysis[];
    wrongQuestionAnalysis: WrongQuestionAnalysis;
    timeDistribution: TimeDistributionAnalysis;
  }): Promise<{
    overallAssessment: string;
    strengthAreas: string[];
    weaknessAreas: string[];
    studyEfficiencyScore: number;
    knowledgeMasteryScore: number;
    improvementSuggestions: string[];
    studyPlan: string;
    encouragement: string;
  }> {
    // 如果没有配置 API Key，使用本地分析
    if (!this.apiKey) {
      return this.generateLocalAnalysis(learningData);
    }

    try {
      const prompt = this.buildAnalysisPrompt(learningData);
      const response = await this.callLlmApi(prompt);
      return this.parseAiResponse(response, learningData);
    } catch (error) {
      this.logger.error('AI 分析失败，使用本地分析:', error);
      return this.generateLocalAnalysis(learningData);
    }
  }

  /**
   * 构建 AI 分析提示词
   */
  private buildAnalysisPrompt(learningData: {
    learningOverview: LearningOverview;
    subjectAnalysis: SubjectAnalysis[];
    difficultyAnalysis: DifficultyAnalysis[];
    wrongQuestionAnalysis: WrongQuestionAnalysis;
    timeDistribution: TimeDistributionAnalysis;
  }): string {
    const {
      learningOverview,
      subjectAnalysis,
      difficultyAnalysis,
      wrongQuestionAnalysis,
      timeDistribution,
    } = learningData;

    const subjectSummary = subjectAnalysis
      .map(
        (s) =>
          `${s.subjectName}: 答题${s.totalQuestions}道，正确率${s.accuracy}%，平均用时${s.avgTimePerQuestion}秒`,
      )
      .join('\n');

    const difficultySummary = difficultyAnalysis
      .map(
        (d) =>
          `${d.difficulty === 'easy' ? '简单' : d.difficulty === 'medium' ? '中等' : '困难'}题: 答题${d.totalQuestions}道，正确率${d.accuracy}%，平均用时${d.avgTime}秒`,
      )
      .join('\n');

    const wrongSummary = wrongQuestionAnalysis.frequentWrongSubjects
      .map((w) => `${w.subjectName}: ${w.wrongCount}道错题`)
      .join('\n');

    const studyHours = timeDistribution.preferredStudyHours
      .map((h) => `${h}:00`)
      .join('、');

    return `你是一位专业的教育评估专家。请根据以下学生的学习数据，生成一份详细的学习评估报告。

## 学习概况
- 完成考试次数: ${learningOverview.totalExams} 次
- 总答题数: ${learningOverview.totalQuestions} 道
- 正确数: ${learningOverview.correctQuestions} 道
- 总体正确率: ${learningOverview.accuracy}%
- 总学习时长: ${Math.round(learningOverview.totalTimeSpent / 60)} 分钟
- 平均每题用时: ${learningOverview.avgTimePerQuestion} 秒
- 学习天数: ${learningOverview.studyDays} 天

## 各科目表现
${subjectSummary || '暂无科目数据'}

## 各难度表现
${difficultySummary || '暂无难度数据'}

## 错题情况
- 未掌握错题总数: ${wrongQuestionAnalysis.totalWrongCount} 道
- 错题分布:
${wrongSummary || '暂无错题数据'}

## 学习时间偏好
- 常用学习时段: ${studyHours || '暂无数据'}

请用以下 JSON 格式回复（不要包含其他内容）：
{
  "overallAssessment": "对学生整体学习情况的评价（2-3句话）",
  "strengthAreas": ["优势领域1", "优势领域2"],
  "weaknessAreas": ["薄弱领域1", "薄弱领域2"],
  "studyEfficiencyScore": 75,
  "knowledgeMasteryScore": 70,
  "improvementSuggestions": ["具体建议1", "具体建议2", "具体建议3"],
  "studyPlan": "针对性的学习计划建议",
  "encouragement": "鼓励话语"
}`;
  }

  /**
   * 调用 LLM API
   */
  private async callLlmApi(prompt: string): Promise<string> {
    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: this.llmModel,
        messages: [
          {
            role: 'system',
            content:
              '你是一位专业的教育评估专家，擅长分析学生的学习数据并提供个性化的学习建议。请始终用 JSON 格式回复。',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.7,
        max_tokens: 1000,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`LLM API 错误: ${response.status} - ${errorText}`);
    }

    const data = (await response.json()) as {
      choices: Array<{ message: { content: string } }>;
    };

    return data.choices[0]?.message?.content || '';
  }

  /**
   * 解析 AI 响应
   */
  private parseAiResponse(
    response: string,
    learningData: {
      learningOverview: LearningOverview;
      subjectAnalysis: SubjectAnalysis[];
    },
  ): {
    overallAssessment: string;
    strengthAreas: string[];
    weaknessAreas: string[];
    studyEfficiencyScore: number;
    knowledgeMasteryScore: number;
    improvementSuggestions: string[];
    studyPlan: string;
    encouragement: string;
  } {
    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]) as {
          overallAssessment?: string;
          strengthAreas?: string[];
          weaknessAreas?: string[];
          studyEfficiencyScore?: number;
          knowledgeMasteryScore?: number;
          improvementSuggestions?: string[];
          studyPlan?: string;
          encouragement?: string;
        };

        return {
          overallAssessment: parsed.overallAssessment || '暂无评价',
          strengthAreas: parsed.strengthAreas || [],
          weaknessAreas: parsed.weaknessAreas || [],
          studyEfficiencyScore:
            parsed.studyEfficiencyScore ||
            learningData.learningOverview.accuracy,
          knowledgeMasteryScore:
            parsed.knowledgeMasteryScore ||
            learningData.learningOverview.accuracy,
          improvementSuggestions: parsed.improvementSuggestions || [],
          studyPlan: parsed.studyPlan || '继续保持学习节奏',
          encouragement: parsed.encouragement || '加油！',
        };
      }
    } catch {
      this.logger.warn('解析 AI 响应失败');
    }

    return this.generateLocalAnalysis(learningData);
  }

  /**
   * 本地分析（当 AI 不可用时）
   */
  private generateLocalAnalysis(learningData: {
    learningOverview: LearningOverview;
    subjectAnalysis: SubjectAnalysis[];
    difficultyAnalysis?: DifficultyAnalysis[];
    wrongQuestionAnalysis?: WrongQuestionAnalysis;
    timeDistribution?: TimeDistributionAnalysis;
  }): {
    overallAssessment: string;
    strengthAreas: string[];
    weaknessAreas: string[];
    studyEfficiencyScore: number;
    knowledgeMasteryScore: number;
    improvementSuggestions: string[];
    studyPlan: string;
    encouragement: string;
  } {
    const { learningOverview, subjectAnalysis } = learningData;
    const accuracy = learningOverview.accuracy;

    // 识别优势和薄弱领域
    const sortedSubjects = [...subjectAnalysis].sort(
      (a, b) => b.accuracy - a.accuracy,
    );
    const strengthAreas = sortedSubjects
      .filter((s) => s.accuracy >= 70)
      .slice(0, 3)
      .map((s) => s.subjectName);
    const weaknessAreas = sortedSubjects
      .filter((s) => s.accuracy < 60)
      .slice(-3)
      .map((s) => s.subjectName);

    // 生成评价
    let overallAssessment: string;
    let encouragement: string;

    if (accuracy >= 85) {
      overallAssessment = `您的学习表现非常出色！整体正确率达到 ${accuracy}%，已完成 ${learningOverview.totalExams} 次考试，累计学习 ${learningOverview.studyDays} 天。您展现了扎实的知识基础和良好的学习习惯。`;
      encouragement = '继续保持这种优秀的学习状态，向更高的目标挑战吧！';
    } else if (accuracy >= 70) {
      overallAssessment = `您的学习进展良好！整体正确率为 ${accuracy}%，已完成 ${learningOverview.totalExams} 次考试。知识掌握较为扎实，但仍有提升空间。`;
      encouragement =
        '您已经打下了不错的基础，再接再厉，相信您能取得更好的成绩！';
    } else if (accuracy >= 50) {
      overallAssessment = `您正在努力学习中！整体正确率为 ${accuracy}%，已完成 ${learningOverview.totalExams} 次考试。建议针对薄弱环节加强练习。`;
      encouragement =
        '学习是一个循序渐进的过程，坚持下去，您会看到明显的进步！';
    } else {
      overallAssessment = `您的学习之旅刚刚开始！整体正确率为 ${accuracy}%。建议从基础知识开始，逐步建立知识体系。`;
      encouragement =
        '每一位高手都是从新手开始的，相信自己，持续学习必有收获！';
    }

    // 生成建议
    const improvementSuggestions: string[] = [];

    if (weaknessAreas.length > 0) {
      improvementSuggestions.push(
        `重点复习薄弱科目：${weaknessAreas.join('、')}`,
      );
    }

    if (
      learningData.wrongQuestionAnalysis &&
      learningData.wrongQuestionAnalysis.totalWrongCount > 0
    ) {
      improvementSuggestions.push(
        `您有 ${learningData.wrongQuestionAnalysis.totalWrongCount} 道错题待复习，建议定期回顾错题本`,
      );
    }

    if (learningOverview.avgTimePerQuestion > 120) {
      improvementSuggestions.push(
        '答题速度较慢，建议提高阅读理解效率，多做限时练习',
      );
    } else if (learningOverview.avgTimePerQuestion < 30) {
      improvementSuggestions.push('答题速度较快，注意审题，避免因粗心失分');
    }

    if (learningOverview.studyDays < 7) {
      improvementSuggestions.push(
        '学习天数较少，建议制定规律的学习计划，保持学习连续性',
      );
    }

    if (improvementSuggestions.length === 0) {
      improvementSuggestions.push('保持当前的学习节奏，继续巩固知识');
      improvementSuggestions.push('尝试挑战更高难度的题目，拓展知识边界');
    }

    // 生成学习计划
    let studyPlan: string;
    if (accuracy < 60) {
      studyPlan =
        '建议每天安排 30-60 分钟专注学习，从基础题目开始，逐步建立信心。每周复习一次错题，确保同类错误不再重犯。';
    } else if (accuracy < 80) {
      studyPlan =
        '建议每天保持 45-90 分钟学习时间，在巩固基础的同时增加中等难度题目练习。每周进行一次综合测试，检验学习效果。';
    } else {
      studyPlan =
        '建议保持当前学习强度，适当增加高难度题目挑战。可以尝试帮助他人解答问题，在教学相长中深化理解。';
    }

    return {
      overallAssessment,
      strengthAreas: strengthAreas.length > 0 ? strengthAreas : ['正在积累中'],
      weaknessAreas:
        weaknessAreas.length > 0 ? weaknessAreas : ['暂无明显薄弱点'],
      studyEfficiencyScore: Math.min(
        100,
        Math.round(accuracy * 0.7 + (learningOverview.studyDays / 30) * 30),
      ),
      knowledgeMasteryScore: accuracy,
      improvementSuggestions,
      studyPlan,
      encouragement,
    };
  }

  /**
   * 获取用户的评估历史
   */
  async getUserEvaluations(
    userId: string,
    page = 1,
    limit = 20,
  ): Promise<{ data: AiEvaluation[]; total: number }> {
    const [data, total] = await this.aiEvaluationRepository.findAndCount({
      where: { userId },
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return { data, total };
  }

  /**
   * 获取评估详情
   */
  async getEvaluation(
    evaluationId: string,
    userId: string,
  ): Promise<AiEvaluation> {
    const evaluation = await this.aiEvaluationRepository.findOne({
      where: { id: evaluationId, userId },
    });

    if (!evaluation) {
      throw new NotFoundException('评估记录不存在');
    }

    return evaluation;
  }
}
