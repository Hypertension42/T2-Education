import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, In } from 'typeorm';
import {
  ExamSession,
  ExamSessionStatus,
  ExamConfig,
} from './entities/exam-session.entity';
import { ExamAnswer } from './entities/exam-answer.entity';
import {
  Question,
  QuestionDifficulty,
} from '../questions/entities/question.entity';
import { Subject } from '../questions/entities/subject.entity';
import { WrongQuestion } from '../questions/entities/wrong-question.entity';
import { PointsService } from '../points/points.service';
import { TransactionType } from '../points/entities/points-transaction.entity';
import { AiAnalysisService } from '../questions/services/ai-analysis.service';
import {
  CreateExamDto,
  SubmitExamAnswerDto,
  FinishExamDto,
  AddToWrongBookDto,
  QueryExamHistoryDto,
  ReplaceQuestionsDto,
} from './dto';

// 数据库查询结果类型定义
interface TotalTimeSpentRaw {
  total: string;
}

interface SubjectStatsRaw {
  subjectId: string;
  subjectName: string;
  totalQuestions: string;
  correctCount: string;
  totalTime: string;
}

interface DifficultyStatsRaw {
  difficulty: string;
  totalQuestions: string;
  correctCount: string;
}

interface DailyStatsRaw {
  date: string;
  examCount: string;
  correctCount: string;
  wrongCount: string;
  timeSpent: string;
}

interface HourlyStatsRaw {
  hour: string;
  count: string;
}

interface WeeklyStatsRaw {
  dayOfWeek: string;
  count: string;
  totalTime: string;
}

interface AvgTimeByDifficultyRaw {
  difficulty: string;
  avgTime: string;
}

@Injectable()
export class ExamService {
  private readonly logger = new Logger(ExamService.name);

  constructor(
    @InjectRepository(ExamSession)
    private readonly examSessionRepo: Repository<ExamSession>,
    @InjectRepository(ExamAnswer)
    private readonly examAnswerRepo: Repository<ExamAnswer>,
    @InjectRepository(Question)
    private readonly questionRepo: Repository<Question>,
    @InjectRepository(Subject)
    private readonly subjectRepo: Repository<Subject>,
    @InjectRepository(WrongQuestion)
    private readonly wrongQuestionRepo: Repository<WrongQuestion>,
    private readonly pointsService: PointsService,
    private readonly dataSource: DataSource,
    private readonly aiAnalysisService: AiAnalysisService,
  ) {}

  /**
   * 获取用户可用的科目列表（用户端）
   */
  async getAvailableSubjects(): Promise<Subject[]> {
    return this.subjectRepo.find({
      where: { isActive: true },
      order: { name: 'ASC' },
    });
  }

  /**
   * 获取科目的统计信息（用于考试配置）
   */
  async getSubjectStats(subjectId: string) {
    const subject = await this.subjectRepo.findOne({
      where: { id: subjectId, isActive: true },
    });

    if (!subject) {
      throw new NotFoundException('科目不存在或已禁用');
    }

    // 统计各难度题目数量
    const stats = await this.questionRepo
      .createQueryBuilder('q')
      .select('q.difficulty', 'difficulty')
      .addSelect('COUNT(*)', 'count')
      .where('q.subject_id = :subjectId', { subjectId })
      .groupBy('q.difficulty')
      .getRawMany<{ difficulty: 'easy' | 'medium' | 'hard'; count: string }>();

    const difficultyStats = {
      easy: 0,
      medium: 0,
      hard: 0,
    };

    stats.forEach((s) => {
      difficultyStats[s.difficulty] = parseInt(s.count, 10);
    });

    return {
      subject,
      questionCount: subject.questionCount,
      difficultyStats,
    };
  }

  /**
   * 创建考试（组卷）- 支持单科目和多科目混合
   */
  async createExam(userId: string, dto: CreateExamDto): Promise<ExamSession> {
    console.log('[ExamService] createExam called with:', { userId, dto });

    // 1. 确定科目ID列表
    let subjectIds: string[] = [];
    if (dto.subjectIds && dto.subjectIds.length > 0) {
      subjectIds = dto.subjectIds;
    } else if (dto.subjectId) {
      subjectIds = [dto.subjectId];
    }

    if (subjectIds.length === 0) {
      throw new BadRequestException('请至少选择一个科目');
    }

    // 2. 验证所有科目
    const subjects = await this.subjectRepo.find({
      where: { id: In(subjectIds), isActive: true },
    });
    console.log(
      '[ExamService] Found subjects:',
      subjects.map((s) => s.name),
    );

    if (subjects.length === 0) {
      throw new NotFoundException('所选科目不存在或已禁用');
    }

    if (subjects.length !== subjectIds.length) {
      throw new BadRequestException('部分科目不存在或已禁用');
    }

    // 3. 根据配置获取题目（支持多科目）
    const questions = await this.selectQuestions(dto, subjectIds);
    console.log('[ExamService] Selected questions count:', questions.length);

    if (questions.length === 0) {
      throw new BadRequestException('没有符合条件的题目，请调整筛选条件');
    }

    // 4. 计算分值分配
    const totalScore = dto.totalScore || 100;
    const scoreConfig: Record<string, number> = {};

    // 按难度分配分值：简单1分，中等2分，困难3分（归一化到总分）
    const difficultyWeight = {
      [QuestionDifficulty.EASY]: 1,
      [QuestionDifficulty.MEDIUM]: 2,
      [QuestionDifficulty.HARD]: 3,
    };

    const totalWeight = questions.reduce(
      (sum, q) => sum + difficultyWeight[q.difficulty],
      0,
    );

    const pointPerWeight = totalScore / totalWeight;

    questions.forEach((q) => {
      scoreConfig[q.id] = Math.round(
        pointPerWeight * difficultyWeight[q.difficulty],
      );
    });

    // 调整分值确保总分正确
    const actualTotal = Object.values(scoreConfig).reduce(
      (sum, s) => sum + s,
      0,
    );
    if (actualTotal !== totalScore && questions.length > 0) {
      scoreConfig[questions[0].id] += totalScore - actualTotal;
    }

    // 5. 检查并扣除积分（每题 1 积分，开始考试时扣除）
    const pointsCost = questions.length;
    const hasEnoughPoints = await this.pointsService.checkBalance(
      userId,
      pointsCost,
    );
    if (!hasEnoughPoints) {
      const account = await this.pointsService.getAccount(userId);
      throw new BadRequestException(
        `积分不足，无法开始考试。当前余额：${account.balance} 积分，本次考试需要：${pointsCost} 积分（${questions.length} 题）`,
      );
    }

    // 扣除积分
    await this.pointsService.deduct(
      userId,
      pointsCost,
      TransactionType.ANSWER,
      undefined, // 暂无 examSessionId，稍后更新
      `开始考试：${questions.length} 题`,
    );

    // 6. 按难度排序题目（由易到难）
    const sortedQuestions = this.sortQuestionsByDifficulty(questions);
    const questionIds = sortedQuestions.map((q) => q.id);

    // 6. 生成考试名称
    const examName =
      dto.name ||
      (subjects.length === 1
        ? `${subjects[0].name}模拟测试`
        : `综合模拟测试（${subjects.length}科目）`);

    const config: ExamConfig = {
      difficultyDistribution: dto.difficultyDistribution as
        | Record<string, number>
        | undefined,
      knowledgePointIds: dto.knowledgePointIds,
      questionTypes: dto.questionTypes,
    };

    // 7. 创建考试会话（多科目时subjectId存第一个）
    const examSession = this.examSessionRepo.create({
      userId,
      subjectId: subjectIds[0], // 主科目
      name: examName,
      config,
      questionIds,
      scoreConfig,
      totalScore,
      timeLimit: dto.timeLimit ? dto.timeLimit * 60 : null, // 转换为秒
      status: ExamSessionStatus.IN_PROGRESS,
      startedAt: new Date(),
    });

    console.log('[ExamService] Saving exam session...');
    try {
      await this.examSessionRepo.save(examSession);
      console.log('[ExamService] Exam session saved with id:', examSession.id);
    } catch (error) {
      console.error('[ExamService] Failed to save exam session:', error);
      throw error;
    }

    // 8. 创建答题记录
    const examAnswers = sortedQuestions.map((q, index) =>
      this.examAnswerRepo.create({
        examSessionId: examSession.id,
        questionId: q.id,
        sequence: index + 1,
        maxScore: scoreConfig[q.id],
        isAnswered: false,
      }),
    );

    await this.examAnswerRepo.save(examAnswers);

    return examSession;
  }

  /**
   * 根据配置选择题目（支持多科目）
   */
  private async selectQuestions(
    dto: CreateExamDto,
    subjectIds: string[],
  ): Promise<Question[]> {
    console.log('[selectQuestions] Starting with subjectIds:', subjectIds);

    const query = this.questionRepo
      .createQueryBuilder('q')
      .where('q.subject_id IN (:...subjectIds)', { subjectIds });

    // 题型筛选
    if (dto.questionTypes && dto.questionTypes.length > 0) {
      query.andWhere('q.type IN (:...types)', { types: dto.questionTypes });
    }

    const allQuestions = await query.getMany();
    console.log(
      '[selectQuestions] Found total questions:',
      allQuestions.length,
    );

    // 按难度分组
    const questionsByDifficulty: Record<string, Question[]> = {
      easy: [],
      medium: [],
      hard: [],
    };

    allQuestions.forEach((q) => {
      if (questionsByDifficulty[q.difficulty]) {
        questionsByDifficulty[q.difficulty].push(q);
      } else {
        // 未知难度归为 medium
        questionsByDifficulty.medium.push(q);
      }
    });

    console.log('[selectQuestions] Questions by difficulty:', {
      easy: questionsByDifficulty.easy.length,
      medium: questionsByDifficulty.medium.length,
      hard: questionsByDifficulty.hard.length,
    });

    // 根据难度分布选择题目
    const selectedQuestions: Question[] = [];
    const totalNeeded = dto.totalQuestions || 20;
    const distribution = dto.difficultyDistribution;

    if (distribution) {
      // 按难度分布选择
      const easyNeeded = distribution.easy || 0;
      const mediumNeeded = distribution.medium || 0;
      const hardNeeded = distribution.hard || 0;

      selectedQuestions.push(
        ...this.shuffleArray([...questionsByDifficulty.easy]).slice(
          0,
          easyNeeded,
        ),
        ...this.shuffleArray([...questionsByDifficulty.medium]).slice(
          0,
          mediumNeeded,
        ),
        ...this.shuffleArray([...questionsByDifficulty.hard]).slice(
          0,
          hardNeeded,
        ),
      );
    } else {
      // 随机选择
      const shuffled = this.shuffleArray([...allQuestions]);
      selectedQuestions.push(...shuffled.slice(0, totalNeeded));
    }

    console.log(
      '[selectQuestions] Selected questions:',
      selectedQuestions.length,
    );
    return selectedQuestions;
  }

  /**
   * 按难度排序题目（由易到难）
   */
  private sortQuestionsByDifficulty(questions: Question[]): Question[] {
    const order = {
      [QuestionDifficulty.EASY]: 1,
      [QuestionDifficulty.MEDIUM]: 2,
      [QuestionDifficulty.HARD]: 3,
    };

    return [...questions].sort(
      (a, b) => order[a.difficulty] - order[b.difficulty],
    );
  }

  /**
   * Fisher-Yates 洗牌算法
   */
  private shuffleArray<T>(array: T[]): T[] {
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
  }

  /**
   * 获取用户进行中的考试（用于恢复未完成的考试）
   */
  async getActiveExam(userId: string) {
    const activeExam = await this.examSessionRepo.findOne({
      where: {
        userId,
        status: ExamSessionStatus.IN_PROGRESS,
      },
      relations: ['subject'],
      order: { startedAt: 'DESC' },
    });

    if (!activeExam) {
      return null;
    }

    // 检查是否超过30天未操作，如果是则自动标记为放弃
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    if (activeExam.startedAt < thirtyDaysAgo) {
      activeExam.status = ExamSessionStatus.ABANDONED;
      await this.examSessionRepo.save(activeExam);
      return null;
    }

    return activeExam;
  }

  /**
   * 获取考试详情（包含题目，用于答题页面）
   */
  async getExamWithQuestions(userId: string, examSessionId: string) {
    const examSession = await this.examSessionRepo.findOne({
      where: { id: examSessionId, userId },
      relations: ['subject'],
    });

    if (!examSession) {
      throw new NotFoundException('考试不存在');
    }

    // 获取题目详情
    const questions = await this.questionRepo.find({
      where: { id: In(examSession.questionIds) },
    });

    // 按顺序排列题目
    const questionMap = new Map(questions.map((q) => [q.id, q]));
    const orderedQuestions = examSession.questionIds
      .map((id) => questionMap.get(id))
      .filter(Boolean);

    // 获取答题记录
    const answers = await this.examAnswerRepo.find({
      where: { examSessionId },
      order: { sequence: 'ASC' },
    });

    // 如果考试已完成，返回完整信息；否则隐藏答案
    const isCompleted = examSession.status === ExamSessionStatus.COMPLETED;

    return {
      examSession,
      questions: orderedQuestions.map((q) => ({
        ...q,
        answer: isCompleted ? q!.answer : undefined,
        explanation: isCompleted ? q!.explanation : undefined,
      })),
      answers,
      scoreConfig: examSession.scoreConfig,
    };
  }

  /**
   * 提交单题答案
   */
  async submitAnswer(
    userId: string,
    dto: SubmitExamAnswerDto,
  ): Promise<ExamAnswer> {
    // 验证考试存在且属于当前用户
    const examSession = await this.examSessionRepo.findOne({
      where: { id: dto.examSessionId, userId },
    });

    if (!examSession) {
      throw new NotFoundException('考试不存在');
    }

    if (examSession.status !== ExamSessionStatus.IN_PROGRESS) {
      throw new BadRequestException('考试已结束，不能提交答案');
    }

    // 获取答题记录
    const examAnswer = await this.examAnswerRepo.findOne({
      where: { examSessionId: dto.examSessionId, questionId: dto.questionId },
    });

    if (!examAnswer) {
      throw new NotFoundException('题目不在本次考试中');
    }

    // 更新答题记录（不立即判断正误，交卷时统一处理）
    examAnswer.userAnswer = dto.userAnswer;
    examAnswer.timeSpent = dto.timeSpent;
    examAnswer.isAnswered = true;

    await this.examAnswerRepo.save(examAnswer);

    return examAnswer;
  }

  /**
   * 交卷
   */
  async finishExam(userId: string, dto: FinishExamDto) {
    return this.dataSource.transaction(async (manager) => {
      // 1. 验证考试
      const examSession = await manager.findOne(ExamSession, {
        where: { id: dto.examSessionId, userId },
        relations: ['subject'],
      });

      if (!examSession) {
        throw new NotFoundException('考试不存在');
      }

      if (examSession.status !== ExamSessionStatus.IN_PROGRESS) {
        throw new BadRequestException('考试已结束');
      }

      // 2. 获取所有答题记录
      const examAnswers = await manager.find(ExamAnswer, {
        where: { examSessionId: examSession.id },
      });

      // 3. 获取题目正确答案
      const questionIds = examAnswers.map((a) => a.questionId);
      const questions = await manager.find(Question, {
        where: { id: In(questionIds) },
      });
      const questionMap = new Map(questions.map((q) => [q.id, q]));

      // 4. 判断正误并计算分数
      let totalScore = 0;
      let correctCount = 0;
      let wrongCount = 0;

      for (const answer of examAnswers) {
        const question = questionMap.get(answer.questionId);
        if (!question) continue;

        if (answer.isAnswered && answer.userAnswer) {
          const isCorrect = this.checkAnswer(
            question.answer,
            answer.userAnswer,
          );
          answer.isCorrect = isCorrect;

          if (isCorrect) {
            answer.score = answer.maxScore;
            totalScore += answer.maxScore;
            correctCount++;
          } else {
            answer.score = 0;
            wrongCount++;
          }
        } else {
          // 未作答
          answer.isCorrect = false;
          answer.score = 0;
          wrongCount++;
        }

        await manager.save(ExamAnswer, answer);

        // 5. 更新题目统计
        question.answerCount += 1;
        if (answer.isCorrect) {
          question.correctCount += 1;
        }
        await manager.save(Question, question);
      }

      // 6. 积分已在开始考试时扣除，此处无需再扣

      // 7. 更新考试会话
      examSession.status = ExamSessionStatus.COMPLETED;
      examSession.score = totalScore;
      examSession.correctCount = correctCount;
      examSession.wrongCount = wrongCount;
      examSession.timeSpent = dto.totalTimeSpent;
      examSession.completedAt = new Date();

      await manager.save(ExamSession, examSession);

      return {
        examSession,
        score: totalScore,
        correctCount,
        wrongCount,
        totalQuestions: examAnswers.length,
        pointsCost: 0, // 积分已在开始考试时扣除
      };
    });
  }

  /**
   * 检查答案是否正确
   */
  private checkAnswer(correctAnswer: string[], userAnswer: string[]): boolean {
    if (correctAnswer.length !== userAnswer.length) {
      return false;
    }

    const sortedCorrect = [...correctAnswer].sort();
    const sortedUser = [...userAnswer].sort();

    return sortedCorrect.every((val, idx) => val === sortedUser[idx]);
  }

  /**
   * 获取考试结果详情（立即返回，不等待解析生成）
   */
  async getExamResult(userId: string, examSessionId: string) {
    const examSession = await this.examSessionRepo.findOne({
      where: { id: examSessionId, userId },
      relations: ['subject'],
    });

    if (!examSession) {
      throw new NotFoundException('考试不存在');
    }

    if (examSession.status !== ExamSessionStatus.COMPLETED) {
      throw new BadRequestException('考试尚未完成');
    }

    // 获取答题记录和题目详情
    const examAnswers = await this.examAnswerRepo.find({
      where: { examSessionId },
      relations: ['question'],
      order: { sequence: 'ASC' },
    });

    return {
      examSession,
      answers: examAnswers.map((a) => ({
        ...a,
        question: a.question
          ? {
              id: a.question.id,
              type: a.question.type,
              content: a.question.content,
              options: a.question.options,
              answer: a.question.answer,
              explanation: a.question.explanation,
              difficulty: a.question.difficulty,
            }
          : null,
      })),
    };
  }

  /**
   * 获取单个题目的解析（如果没有则生成）
   */
  async getQuestionExplanation(
    userId: string,
    questionId: string,
  ): Promise<{ explanation: string | null; isGenerated: boolean }> {
    const question = await this.questionRepo.findOne({
      where: { id: questionId },
    });

    if (!question) {
      throw new NotFoundException('题目不存在');
    }

    // 如果已有解析，直接返回
    if (question.explanation) {
      return { explanation: question.explanation, isGenerated: false };
    }

    // 生成解析
    try {
      const explanation = await this.generateExplanationForQuestion(question);
      if (explanation) {
        question.explanation = explanation;
        await this.questionRepo.save(question);
        return { explanation, isGenerated: true };
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.warn(`生成解析失败: ${message}`);
    }

    return { explanation: null, isGenerated: false };
  }

  /**
   * 为单个题目生成 AI 解析
   */
  private async generateExplanationForQuestion(
    question: Question,
  ): Promise<string | null> {
    try {
      // 构建题目内容
      const optionsText = question.options
        ? Object.entries(question.options)
            .map(([key, value]) => `${key}. ${value}`)
            .join('\n')
        : '';

      const questionContent = `${question.content}\n${optionsText}`;
      const correctAnswer = question.answer?.join(', ') || '';

      // 调用 AI 分析服务
      const result = await this.aiAnalysisService.analyzeWithLlm(
        questionContent,
        question.options || {},
      );

      if (result.explanation) {
        return result.explanation;
      }

      // 如果 LLM 没有返回解析，生成一个基础解析
      return `正确答案是 ${correctAnswer}。`;
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.warn(`生成解析失败: ${message}`);
      return null;
    }
  }

  /**
   * 批量添加错题到错题本
   */
  async addToWrongBook(userId: string, dto: AddToWrongBookDto) {
    const examAnswers = await this.examAnswerRepo.find({
      where: { id: In(dto.examAnswerIds) },
      relations: ['examSession'],
    });

    // 验证答题记录属于当前用户且是错题
    const validAnswers = examAnswers.filter(
      (a) =>
        a.examSession.userId === userId &&
        a.isCorrect === false &&
        !a.addedToWrongBook,
    );

    if (validAnswers.length === 0) {
      return { added: 0 };
    }

    // 添加到错题本
    for (const answer of validAnswers) {
      const existingWrongQuestion = await this.wrongQuestionRepo.findOne({
        where: { userId, questionId: answer.questionId },
      });

      if (existingWrongQuestion) {
        existingWrongQuestion.wrongCount += 1;
        existingWrongQuestion.lastWrongAt = new Date();
        existingWrongQuestion.isMastered = false;
        await this.wrongQuestionRepo.save(existingWrongQuestion);
      } else {
        const wrongQuestion = this.wrongQuestionRepo.create({
          userId,
          questionId: answer.questionId,
          wrongCount: 1,
          lastWrongAt: new Date(),
          isMastered: false,
        });
        await this.wrongQuestionRepo.save(wrongQuestion);
      }

      answer.addedToWrongBook = true;
      await this.examAnswerRepo.save(answer);
    }

    return { added: validAnswers.length };
  }

  /**
   * 获取用户考试历史
   */
  async getExamHistory(userId: string, dto: QueryExamHistoryDto) {
    const query = this.examSessionRepo
      .createQueryBuilder('e')
      .leftJoinAndSelect('e.subject', 'subject')
      .where('e.user_id = :userId', { userId });

    if (dto.subjectId) {
      query.andWhere('e.subject_id = :subjectId', { subjectId: dto.subjectId });
    }

    if (dto.status) {
      query.andWhere('e.status = :status', { status: dto.status });
    }

    const page = dto.page || 1;
    const limit = dto.limit || 10;

    query
      .orderBy('e.created_at', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [data, total] = await query.getManyAndCount();

    return {
      data,
      total,
      page,
      limit,
    };
  }

  /**
   * 放弃考试
   */
  async abandonExam(userId: string, examSessionId: string) {
    const examSession = await this.examSessionRepo.findOne({
      where: { id: examSessionId, userId },
    });

    if (!examSession) {
      throw new NotFoundException('考试不存在');
    }

    if (examSession.status !== ExamSessionStatus.IN_PROGRESS) {
      throw new BadRequestException('考试已结束');
    }

    examSession.status = ExamSessionStatus.ABANDONED;
    await this.examSessionRepo.save(examSession);

    return { success: true };
  }

  /**
   * 替换题目（换题功能）
   * 每张试卷有3次免费换题机会，超过后每换一题扣除1积分
   */
  async replaceQuestions(userId: string, dto: ReplaceQuestionsDto) {
    const FREE_REPLACE_LIMIT = 3; // 免费换题次数

    // 1. 验证考试存在且进行中
    const examSession = await this.examSessionRepo.findOne({
      where: { id: dto.examSessionId, userId },
    });

    if (!examSession) {
      throw new NotFoundException('考试不存在');
    }

    if (examSession.status !== ExamSessionStatus.IN_PROGRESS) {
      throw new BadRequestException('考试已结束，不能换题');
    }

    // 2. 计算需要扣除的积分
    const replaceCount = dto.questionIds.length;
    const currentReplacedCount = examSession.replacedCount || 0;
    const remainingFree = Math.max(
      0,
      FREE_REPLACE_LIMIT - currentReplacedCount,
    );
    const paidReplaceCount = Math.max(0, replaceCount - remainingFree);

    // 3. 如果需要扣积分，先检查余额
    if (paidReplaceCount > 0) {
      const account = await this.pointsService.getAccount(userId);
      if (account.balance < paidReplaceCount) {
        throw new BadRequestException(
          `积分不足。本次需要扣除 ${paidReplaceCount} 积分（免费次数已用完），当前余额 ${account.balance} 积分`,
        );
      }
    }

    // 4. 验证要替换的题目确实在考试中
    const existingQuestionIds = examSession.questionIds;
    const toReplaceIds = dto.questionIds;

    for (const id of toReplaceIds) {
      if (!existingQuestionIds.includes(id)) {
        throw new BadRequestException(`题目 ${id} 不在本次考试中`);
      }
    }

    // 3. 获取当前考试的题目详情，用于了解题型
    const currentQuestions = await this.questionRepo.find({
      where: { id: In(toReplaceIds) },
    });

    // 4. 按题型分组需要替换的数量
    const replaceByType: Record<string, number> = {};
    currentQuestions.forEach((q) => {
      replaceByType[q.type] = (replaceByType[q.type] || 0) + 1;
    });

    // 5. 找到可替换的新题目（同科目、同题型、不在当前试卷中）
    const excludeIds = existingQuestionIds;
    const newQuestions: Question[] = [];

    for (const [qType, count] of Object.entries(replaceByType)) {
      const candidates = await this.questionRepo
        .createQueryBuilder('q')
        .where('q.subject_id = :subjectId', {
          subjectId: examSession.subjectId,
        })
        .andWhere('q.type = :qType', { qType })
        .andWhere('q.id NOT IN (:...excludeIds)', { excludeIds })
        .orderBy('RANDOM()')
        .limit(count)
        .getMany();

      if (candidates.length < count) {
        throw new BadRequestException(
          `没有足够的${qType === 'single_choice' ? '单选题' : '多选题'}可供替换`,
        );
      }

      newQuestions.push(...candidates);
    }

    // 6. 更新考试会话的题目列表
    const newQuestionIds = [...existingQuestionIds];
    const newScoreConfig = { ...examSession.scoreConfig };

    for (let i = 0; i < toReplaceIds.length; i++) {
      const oldId = toReplaceIds[i];
      const newQuestion = newQuestions[i];
      const oldIndex = newQuestionIds.indexOf(oldId);

      if (oldIndex !== -1) {
        // 替换题目ID
        newQuestionIds[oldIndex] = newQuestion.id;

        // 转移分值配置
        newScoreConfig[newQuestion.id] = newScoreConfig[oldId];
        delete newScoreConfig[oldId];
      }
    }

    examSession.questionIds = newQuestionIds;
    examSession.scoreConfig = newScoreConfig;
    examSession.replacedCount = currentReplacedCount + replaceCount;
    await this.examSessionRepo.save(examSession);

    // 7. 扣除积分（如果需要）
    if (paidReplaceCount > 0) {
      await this.pointsService.deduct(
        userId,
        paidReplaceCount,
        TransactionType.ANSWER,
        undefined, // relatedId
        `换题扣除积分（${paidReplaceCount}题）`,
      );
    }

    // 8. 更新答题记录
    for (let i = 0; i < toReplaceIds.length; i++) {
      const oldId = toReplaceIds[i];
      const newQuestion = newQuestions[i];

      // 获取旧的答题记录
      const oldAnswer = await this.examAnswerRepo.findOne({
        where: { examSessionId: examSession.id, questionId: oldId },
      });

      if (oldAnswer) {
        // 更新为新题目
        oldAnswer.questionId = newQuestion.id;
        oldAnswer.userAnswer = null;
        oldAnswer.isAnswered = false;
        oldAnswer.isCorrect = null;
        oldAnswer.score = 0;
        oldAnswer.timeSpent = 0;
        oldAnswer.maxScore = newScoreConfig[newQuestion.id];
        await this.examAnswerRepo.save(oldAnswer);
      }
    }

    // 8. 返回更新后的考试详情
    return this.getExamWithQuestions(userId, examSession.id);
  }

  /**
   * 获取用户错题统计（按科目和难度分组）
   */
  async getWrongQuestionStats(userId: string) {
    // 查询用户未掌握的错题，关联题目信息
    const wrongQuestions = await this.wrongQuestionRepo
      .createQueryBuilder('wq')
      .leftJoinAndSelect('wq.question', 'q')
      .leftJoinAndSelect('q.subject', 's')
      .where('wq.user_id = :userId', { userId })
      .andWhere('wq.is_mastered = false')
      .getMany();

    // 按科目分组统计
    const subjectStats: Record<
      string,
      {
        subjectId: string;
        subjectName: string;
        totalCount: number;
        difficultyStats: { easy: number; medium: number; hard: number };
      }
    > = {};

    for (const wq of wrongQuestions) {
      if (!wq.question || !wq.question.subject) continue;

      const subjectId = wq.question.subjectId;
      const subjectName = wq.question.subject.name;
      const difficulty = wq.question.difficulty;

      if (!subjectStats[subjectId]) {
        subjectStats[subjectId] = {
          subjectId,
          subjectName,
          totalCount: 0,
          difficultyStats: { easy: 0, medium: 0, hard: 0 },
        };
      }

      subjectStats[subjectId].totalCount += 1;
      if (
        difficulty === QuestionDifficulty.EASY ||
        difficulty === QuestionDifficulty.MEDIUM ||
        difficulty === QuestionDifficulty.HARD
      ) {
        const diffKey = difficulty as 'easy' | 'medium' | 'hard';
        subjectStats[subjectId].difficultyStats[diffKey] += 1;
      }
    }

    return {
      totalWrongCount: wrongQuestions.length,
      subjects: Object.values(subjectStats),
    };
  }

  /**
   * 从错题本创建考试
   */
  async createExamFromWrongQuestions(userId: string, dto: CreateExamDto) {
    // 1. 获取用户的错题
    const wrongQuestionsQuery = this.wrongQuestionRepo
      .createQueryBuilder('wq')
      .leftJoinAndSelect('wq.question', 'q')
      .where('wq.user_id = :userId', { userId })
      .andWhere('wq.is_mastered = false');

    // 按科目筛选
    if (dto.subjectIds && dto.subjectIds.length > 0) {
      wrongQuestionsQuery.andWhere('q.subject_id IN (:...subjectIds)', {
        subjectIds: dto.subjectIds,
      });
    } else if (dto.subjectId) {
      wrongQuestionsQuery.andWhere('q.subject_id = :subjectId', {
        subjectId: dto.subjectId,
      });
    }

    const wrongQuestions = await wrongQuestionsQuery.getMany();

    if (wrongQuestions.length === 0) {
      throw new BadRequestException('没有符合条件的错题');
    }

    // 2. 按难度分组错题
    const questionsByDifficulty: Record<string, Question[]> = {
      easy: [],
      medium: [],
      hard: [],
    };

    wrongQuestions.forEach((wq) => {
      if (wq.question) {
        const difficulty = wq.question.difficulty;
        if (questionsByDifficulty[difficulty]) {
          questionsByDifficulty[difficulty].push(wq.question);
        } else {
          questionsByDifficulty.medium.push(wq.question);
        }
      }
    });

    // 3. 根据难度分布选择题目
    const selectedQuestions: Question[] = [];
    const distribution = dto.difficultyDistribution || {
      easy: 0,
      medium: 0,
      hard: 0,
    };

    for (const [difficulty, count] of Object.entries(distribution)) {
      const available = questionsByDifficulty[difficulty] || [];
      const shuffled = this.shuffleArray([...available]);
      selectedQuestions.push(...shuffled.slice(0, Number(count)));
    }

    // 如果难度分布的题目不够，从其他难度补充
    const totalNeeded = dto.totalQuestions || 20;
    if (selectedQuestions.length < totalNeeded) {
      const selectedIds = new Set(selectedQuestions.map((q) => q.id));
      const allQuestions = wrongQuestions
        .map((wq) => wq.question)
        .filter((q): q is Question => q !== null && !selectedIds.has(q.id));
      const shuffled = this.shuffleArray(allQuestions);
      selectedQuestions.push(
        ...shuffled.slice(0, totalNeeded - selectedQuestions.length),
      );
    }

    if (selectedQuestions.length === 0) {
      throw new BadRequestException('没有足够的错题');
    }

    // 4. 计算分数配置
    const scoreConfig: Record<string, number> = {};
    let totalScore = 0;
    const baseScore = 5;

    selectedQuestions.forEach((q) => {
      scoreConfig[q.id] = baseScore;
      totalScore += baseScore;
    });

    // 5. 获取科目信息（用于命名）
    const firstQuestion = selectedQuestions[0];
    const subject = await this.subjectRepo.findOne({
      where: { id: firstQuestion.subjectId },
    });

    // 6. 创建考试会话
    const examSession = this.examSessionRepo.create({
      userId,
      subjectId: firstQuestion.subjectId,
      name: `错题重做 - ${subject?.name || '综合'} (${selectedQuestions.length}题)`,
      questionIds: selectedQuestions.map((q) => q.id),
      scoreConfig,
      totalScore,
      timeLimit: dto.timeLimit ? dto.timeLimit * 60 : null,
      status: ExamSessionStatus.IN_PROGRESS,
      startedAt: new Date(),
    });

    await this.examSessionRepo.save(examSession);

    // 7. 创建答题记录
    const answers: ExamAnswer[] = [];
    for (let i = 0; i < selectedQuestions.length; i++) {
      const question = selectedQuestions[i];
      const answer = this.examAnswerRepo.create({
        examSessionId: examSession.id,
        questionId: question.id,
        sequence: i + 1,
        maxScore: scoreConfig[question.id],
      });
      answers.push(answer);
    }

    await this.examAnswerRepo.save(answers);

    return examSession;
  }

  /**
   * 获取用户学习统计概览
   */
  async getLearningStats(userId: string) {
    // 1. 总体统计
    const totalExams = await this.examSessionRepo.count({
      where: { userId, status: ExamSessionStatus.COMPLETED },
    });

    const totalAnswers = await this.examAnswerRepo
      .createQueryBuilder('ea')
      .leftJoin('ea.examSession', 'es')
      .where('es.userId = :userId', { userId })
      .andWhere('es.status = :status', { status: ExamSessionStatus.COMPLETED })
      .getCount();

    const correctAnswers = await this.examAnswerRepo
      .createQueryBuilder('ea')
      .leftJoin('ea.examSession', 'es')
      .where('es.userId = :userId', { userId })
      .andWhere('es.status = :status', { status: ExamSessionStatus.COMPLETED })
      .andWhere('ea.isCorrect = true')
      .getCount();

    const totalTimeSpent = await this.examSessionRepo
      .createQueryBuilder('es')
      .select('COALESCE(SUM(es.timeSpent), 0)', 'total')
      .where('es.userId = :userId', { userId })
      .andWhere('es.status = :status', { status: ExamSessionStatus.COMPLETED })
      .getRawOne<TotalTimeSpentRaw>();

    const accuracy =
      totalAnswers > 0 ? Math.round((correctAnswers / totalAnswers) * 100) : 0;

    // 2. 按科目统计
    const subjectStats = await this.examAnswerRepo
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
      .addSelect('COALESCE(SUM(ea.timeSpent), 0)', 'totalTime')
      .where('es.userId = :userId', { userId })
      .andWhere('es.status = :status', { status: ExamSessionStatus.COMPLETED })
      .groupBy('s.id')
      .addGroupBy('s.name')
      .getRawMany<SubjectStatsRaw>();

    // 3. 按难度统计
    const difficultyStats = await this.examAnswerRepo
      .createQueryBuilder('ea')
      .leftJoin('ea.examSession', 'es')
      .leftJoin('ea.question', 'q')
      .select('q.difficulty', 'difficulty')
      .addSelect('COUNT(*)', 'totalQuestions')
      .addSelect(
        'SUM(CASE WHEN ea.isCorrect = true THEN 1 ELSE 0 END)',
        'correctCount',
      )
      .where('es.userId = :userId', { userId })
      .andWhere('es.status = :status', { status: ExamSessionStatus.COMPLETED })
      .groupBy('q.difficulty')
      .getRawMany<DifficultyStatsRaw>();

    // 4. 最近7天每日统计
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const dailyStats = await this.examSessionRepo
      .createQueryBuilder('es')
      .select("TO_CHAR(es.completedAt, 'YYYY-MM-DD')", 'date')
      .addSelect('COUNT(*)', 'examCount')
      .addSelect('COALESCE(SUM(es.correctCount), 0)', 'correctCount')
      .addSelect('COALESCE(SUM(es.wrongCount), 0)', 'wrongCount')
      .addSelect('COALESCE(SUM(es.timeSpent), 0)', 'timeSpent')
      .where('es.userId = :userId', { userId })
      .andWhere('es.status = :status', { status: ExamSessionStatus.COMPLETED })
      .andWhere('es.completedAt >= :startDate', { startDate: sevenDaysAgo })
      .groupBy("TO_CHAR(es.completedAt, 'YYYY-MM-DD')")
      .orderBy("TO_CHAR(es.completedAt, 'YYYY-MM-DD')", 'ASC')
      .getRawMany<DailyStatsRaw>();

    // 5. 最近考试记录
    const recentExams = await this.examSessionRepo.find({
      where: { userId, status: ExamSessionStatus.COMPLETED },
      relations: ['subject'],
      order: { completedAt: 'DESC' },
      take: 10,
    });

    return {
      overview: {
        totalExams,
        totalQuestions: totalAnswers,
        correctQuestions: correctAnswers,
        accuracy,
        totalTimeSpent: parseInt(totalTimeSpent?.total || '0', 10),
      },
      subjectStats: subjectStats.map((s) => ({
        subjectId: s.subjectId,
        subjectName: s.subjectName,
        totalQuestions: parseInt(s.totalQuestions, 10),
        correctCount: parseInt(s.correctCount, 10),
        accuracy:
          parseInt(s.totalQuestions, 10) > 0
            ? Math.round(
                (parseInt(s.correctCount, 10) /
                  parseInt(s.totalQuestions, 10)) *
                  100,
              )
            : 0,
        totalTime: parseInt(s.totalTime, 10),
      })),
      difficultyStats: difficultyStats.map((d) => ({
        difficulty: d.difficulty,
        totalQuestions: parseInt(d.totalQuestions, 10),
        correctCount: parseInt(d.correctCount, 10),
        accuracy:
          parseInt(d.totalQuestions, 10) > 0
            ? Math.round(
                (parseInt(d.correctCount, 10) /
                  parseInt(d.totalQuestions, 10)) *
                  100,
              )
            : 0,
      })),
      dailyStats: dailyStats.map((d) => ({
        date: d.date,
        examCount: parseInt(d.examCount, 10),
        correctCount: parseInt(d.correctCount, 10),
        wrongCount: parseInt(d.wrongCount, 10),
        totalQuestions:
          parseInt(d.correctCount, 10) + parseInt(d.wrongCount, 10),
        timeSpent: parseInt(d.timeSpent, 10),
      })),
      recentExams: recentExams.map((e) => ({
        id: e.id,
        name: e.name,
        subjectName: e.subject?.name,
        score: e.score,
        totalScore: e.totalScore,
        correctCount: e.correctCount,
        wrongCount: e.wrongCount,
        accuracy:
          e.correctCount + e.wrongCount > 0
            ? Math.round(
                (e.correctCount / (e.correctCount + e.wrongCount)) * 100,
              )
            : 0,
        timeSpent: e.timeSpent,
        completedAt: e.completedAt,
      })),
    };
  }

  /**
   * 获取用户答题时间分布统计
   */
  async getTimeDistributionStats(userId: string) {
    // 按小时统计答题量（24小时分布）
    const hourlyStats = await this.examSessionRepo
      .createQueryBuilder('es')
      .select('EXTRACT(HOUR FROM es.startedAt)', 'hour')
      .addSelect('COUNT(*)', 'count')
      .where('es.userId = :userId', { userId })
      .andWhere('es.status = :status', { status: ExamSessionStatus.COMPLETED })
      .groupBy('EXTRACT(HOUR FROM es.startedAt)')
      .orderBy('hour', 'ASC')
      .getRawMany<HourlyStatsRaw>();

    // 按星期统计（周一到周日）
    const weeklyStats = await this.examSessionRepo
      .createQueryBuilder('es')
      .select('EXTRACT(DOW FROM es.startedAt)', 'dayOfWeek')
      .addSelect('COUNT(*)', 'count')
      .addSelect('COALESCE(SUM(es.timeSpent), 0)', 'totalTime')
      .where('es.userId = :userId', { userId })
      .andWhere('es.status = :status', { status: ExamSessionStatus.COMPLETED })
      .groupBy('EXTRACT(DOW FROM es.startedAt)')
      .getRawMany<WeeklyStatsRaw>();

    // 单题平均用时统计（按难度）
    const avgTimeByDifficulty = await this.examAnswerRepo
      .createQueryBuilder('ea')
      .leftJoin('ea.examSession', 'es')
      .leftJoin('ea.question', 'q')
      .select('q.difficulty', 'difficulty')
      .addSelect('AVG(ea.timeSpent)', 'avgTime')
      .where('es.userId = :userId', { userId })
      .andWhere('es.status = :status', { status: ExamSessionStatus.COMPLETED })
      .andWhere('ea.timeSpent > 0')
      .groupBy('q.difficulty')
      .getRawMany<AvgTimeByDifficultyRaw>();

    return {
      hourlyDistribution: hourlyStats.map((h) => ({
        hour: parseInt(h.hour, 10),
        count: parseInt(h.count, 10),
      })),
      weeklyDistribution: weeklyStats.map((w) => ({
        dayOfWeek: parseInt(w.dayOfWeek, 10), // 0=Sunday, 1=Monday, ...
        count: parseInt(w.count, 10),
        totalTime: parseInt(w.totalTime, 10),
      })),
      avgTimeByDifficulty: avgTimeByDifficulty.map((a) => ({
        difficulty: a.difficulty,
        avgTime: Math.round(parseFloat(a.avgTime) || 0),
      })),
    };
  }
}
