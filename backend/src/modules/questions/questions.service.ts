import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Question } from './entities/question.entity';
import { Answer } from './entities/answer.entity';
import { WrongQuestion } from './entities/wrong-question.entity';
import { PointsService } from '../points/points.service';
import { TransactionType } from '../points/entities/points-transaction.entity';
import { SubmitAnswerDto } from './dto';

@Injectable()
export class QuestionsService {
  constructor(
    @InjectRepository(Question)
    private readonly questionRepository: Repository<Question>,
    @InjectRepository(Answer)
    private readonly answerRepository: Repository<Answer>,
    @InjectRepository(WrongQuestion)
    private readonly wrongQuestionRepository: Repository<WrongQuestion>,
    private readonly pointsService: PointsService,
    private readonly dataSource: DataSource,
  ) {}

  /**
   * 提交答案（需消耗1积分）
   */
  async submitAnswer(
    userId: string,
    dto: SubmitAnswerDto,
  ): Promise<{ answer: Answer; isCorrect: boolean; correctAnswer: string[] }> {
    const POINTS_COST = 1;

    return this.dataSource.transaction(async (manager) => {
      // 1. 检查问题是否存在
      const question = await manager.findOne(Question, {
        where: { id: dto.questionId },
      });

      if (!question) {
        throw new NotFoundException('问题不存在');
      }

      // 2. 检查是否已回答过
      const existingAnswer = await manager.findOne(Answer, {
        where: { userId, questionId: dto.questionId },
      });

      if (existingAnswer) {
        throw new BadRequestException('该问题已回答，不可重复提交');
      }

      // 3. 扣除积分（在事务中，失败会回滚）
      await this.pointsService.deduct(
        userId,
        POINTS_COST,
        TransactionType.ANSWER,
        dto.questionId,
        `回答问题：${question.content.substring(0, 30)}...`,
      );

      // 4. 判断答案正确性
      const isCorrect = this.checkAnswer(question.answer, dto.userAnswer);

      // 5. 保存答案记录
      const answer = manager.create(Answer, {
        userId,
        questionId: dto.questionId,
        userAnswer: dto.userAnswer,
        isCorrect,
        timeSpent: dto.timeSpent,
        pointsCost: POINTS_COST,
      });
      await manager.save(Answer, answer);

      // 6. 更新问题统计
      question.answerCount += 1;
      if (isCorrect) {
        question.correctCount += 1;
      }
      await manager.save(Question, question);

      // 7. 如果答错，更新错题本
      if (!isCorrect) {
        await this.addToWrongQuestions(userId, dto.questionId, manager);
      }

      return {
        answer,
        isCorrect,
        correctAnswer: question.answer,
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
   * 添加到错题本
   */
  private async addToWrongQuestions(
    userId: string,
    questionId: string,
    manager: import('typeorm').EntityManager,
  ): Promise<void> {
    const existingWrongQuestion = await manager.findOne(WrongQuestion, {
      where: { userId, questionId },
    });

    if (existingWrongQuestion) {
      existingWrongQuestion.wrongCount += 1;
      existingWrongQuestion.lastWrongAt = new Date();
      existingWrongQuestion.isMastered = false;
      await manager.save(WrongQuestion, existingWrongQuestion);
    } else {
      const wrongQuestion = manager.create(WrongQuestion, {
        userId,
        questionId,
        wrongCount: 1,
        lastWrongAt: new Date(),
        isMastered: false,
      });
      await manager.save(WrongQuestion, wrongQuestion);
    }
  }

  /**
   * 获取问题详情
   */
  async getQuestion(questionId: string): Promise<Question> {
    const question = await this.questionRepository.findOne({
      where: { id: questionId },
      relations: ['subject'],
    });

    if (!question) {
      throw new NotFoundException('问题不存在');
    }

    return question;
  }

  /**
   * 获取用户答题历史
   */
  async getUserAnswers(
    userId: string,
    page = 1,
    limit = 20,
  ): Promise<{ data: Answer[]; total: number }> {
    const [data, total] = await this.answerRepository.findAndCount({
      where: { userId },
      relations: ['question'],
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return { data, total };
  }

  /**
   * 获取用户错题本（支持按科目筛选）
   */
  async getWrongQuestions(
    userId: string,
    page = 1,
    limit = 20,
    subjectId?: string,
    isMastered?: boolean,
  ): Promise<{ data: WrongQuestion[]; total: number }> {
    console.log('[getWrongQuestions] params:', {
      userId,
      page,
      limit,
      subjectId,
      isMastered,
    });
    const query = this.wrongQuestionRepository
      .createQueryBuilder('wq')
      .leftJoinAndSelect('wq.question', 'question')
      .leftJoinAndSelect('question.subject', 'subject')
      .where('wq.userId = :userId', { userId });

    // 按掌握状态筛选（默认显示未掌握的）
    if (isMastered !== undefined) {
      query.andWhere('wq.isMastered = :isMastered', { isMastered });
    } else {
      query.andWhere('wq.isMastered = false');
    }

    // 按科目筛选
    if (subjectId) {
      query.andWhere('question.subjectId = :subjectId', { subjectId });
    }

    query
      .orderBy('wq.wrongCount', 'DESC')
      .addOrderBy('wq.lastWrongAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [data, total] = await query.getManyAndCount();

    return { data, total };
  }

  /**
   * 获取错题统计
   */
  async getWrongQuestionsStats(userId: string) {
    // 总错题数
    const totalWrong = await this.wrongQuestionRepository.count({
      where: { userId, isMastered: false },
    });

    // 已掌握数
    const totalMastered = await this.wrongQuestionRepository.count({
      where: { userId, isMastered: true },
    });

    // 按科目统计
    const bySubject = await this.wrongQuestionRepository
      .createQueryBuilder('wq')
      .leftJoin('wq.question', 'question')
      .leftJoin('question.subject', 'subject')
      .select('subject.id', 'subjectId')
      .addSelect('subject.name', 'subjectName')
      .addSelect('COUNT(*)', 'count')
      .where('wq.userId = :userId', { userId })
      .andWhere('wq.isMastered = false')
      .groupBy('subject.id')
      .addGroupBy('subject.name')
      .getRawMany();

    return {
      totalWrong,
      totalMastered,
      bySubject,
    };
  }

  /**
   * 标记错题为已复习（掌握）
   */
  async markWrongQuestionAsReviewed(
    userId: string,
    wrongQuestionId: string,
  ): Promise<WrongQuestion> {
    const wrongQuestion = await this.wrongQuestionRepository.findOne({
      where: { id: wrongQuestionId, userId },
      relations: ['question'],
    });

    if (!wrongQuestion) {
      throw new NotFoundException('错题记录不存在');
    }

    wrongQuestion.isMastered = true;
    return this.wrongQuestionRepository.save(wrongQuestion);
  }

  /**
   * 删除错题记录
   */
  async deleteWrongQuestion(
    userId: string,
    wrongQuestionId: string,
  ): Promise<void> {
    const wrongQuestion = await this.wrongQuestionRepository.findOne({
      where: { id: wrongQuestionId, userId },
    });

    if (!wrongQuestion) {
      throw new NotFoundException('错题记录不存在');
    }

    await this.wrongQuestionRepository.remove(wrongQuestion);
  }
}
