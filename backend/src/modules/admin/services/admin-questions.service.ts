import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  Question,
  QuestionType,
  QuestionDifficulty,
} from '../../questions/entities/question.entity';
import { Subject } from '../../questions/entities/subject.entity';
import {
  QueryQuestionsDto,
  CreateQuestionDto,
  UpdateQuestionDto,
} from '../dto/admin-question.dto';
import { PaginatedResponse } from '../interfaces/paginated-response.interface';

/**
 * 管理员题目服务
 */
@Injectable()
export class AdminQuestionsService {
  constructor(
    @InjectRepository(Question)
    private readonly questionRepo: Repository<Question>,
    @InjectRepository(Subject)
    private readonly subjectRepo: Repository<Subject>,
  ) {}

  /**
   * 获取题目列表（分页）
   */
  async findAll(
    query: QueryQuestionsDto,
  ): Promise<PaginatedResponse<Question>> {
    const { page = 1, limit = 20, search, subjectId, type, difficulty } = query;
    const skip = (page - 1) * limit;

    const queryBuilder = this.questionRepo
      .createQueryBuilder('question')
      .leftJoinAndSelect('question.subject', 'subject');

    if (search) {
      queryBuilder.andWhere('question.content LIKE :search', {
        search: `%${search}%`,
      });
    }

    if (subjectId) {
      queryBuilder.andWhere('question.subjectId = :subjectId', { subjectId });
    }

    if (type) {
      queryBuilder.andWhere('question.type = :type', { type });
    }

    if (difficulty) {
      queryBuilder.andWhere('question.difficulty = :difficulty', {
        difficulty,
      });
    }

    queryBuilder.orderBy('question.createdAt', 'DESC').skip(skip).take(limit);

    const [data, total] = await queryBuilder.getManyAndCount();

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * 获取单个题目
   */
  async findOne(id: string): Promise<Question> {
    const question = await this.questionRepo.findOne({
      where: { id },
      relations: ['subject'],
    });
    if (!question) {
      throw new NotFoundException('题目不存在');
    }
    return question;
  }

  /**
   * 创建题目
   */
  async create(dto: CreateQuestionDto): Promise<Question> {
    // 验证科目存在
    const subject = await this.subjectRepo.findOne({
      where: { id: dto.subjectId },
    });
    if (!subject) {
      throw new NotFoundException('科目不存在');
    }

    const question = this.questionRepo.create({
      subjectId: dto.subjectId,
      type: dto.type,
      content: dto.content,
      options: dto.options,
      answer: dto.answer,
      explanation: dto.explanation || null,
      difficulty: dto.difficulty || QuestionDifficulty.MEDIUM,
    });

    const saved = await this.questionRepo.save(question);

    // 更新科目题目数量
    await this.subjectRepo.increment({ id: dto.subjectId }, 'questionCount', 1);

    return saved;
  }

  /**
   * 更新题目
   */
  async update(id: string, dto: UpdateQuestionDto): Promise<Question> {
    const question = await this.findOne(id);
    const oldSubjectId = question.subjectId;

    // 如果更改了科目，验证新科目存在
    if (dto.subjectId && dto.subjectId !== oldSubjectId) {
      const subject = await this.subjectRepo.findOne({
        where: { id: dto.subjectId },
      });
      if (!subject) {
        throw new NotFoundException('科目不存在');
      }
    }

    Object.assign(question, dto);
    const saved = await this.questionRepo.save(question);

    // 如果更改了科目，更新科目题目数量
    if (dto.subjectId && dto.subjectId !== oldSubjectId) {
      await this.subjectRepo.decrement(
        { id: oldSubjectId },
        'questionCount',
        1,
      );
      await this.subjectRepo.increment(
        { id: dto.subjectId },
        'questionCount',
        1,
      );
    }

    return saved;
  }

  /**
   * 删除题目
   */
  async remove(id: string): Promise<void> {
    const question = await this.findOne(id);
    const subjectId = question.subjectId;

    await this.questionRepo.remove(question);

    // 更新科目题目数量
    await this.subjectRepo.decrement({ id: subjectId }, 'questionCount', 1);
  }

  /**
   * 获取题目统计
   */
  async getStats(): Promise<{
    total: number;
    singleChoice: number;
    multipleChoice: number;
    easy: number;
    medium: number;
    hard: number;
  }> {
    const [total, singleChoice, multipleChoice, easy, medium, hard] =
      await Promise.all([
        this.questionRepo.count(),
        this.questionRepo.count({
          where: { type: QuestionType.SINGLE_CHOICE },
        }),
        this.questionRepo.count({
          where: { type: QuestionType.MULTIPLE_CHOICE },
        }),
        this.questionRepo.count({
          where: { difficulty: QuestionDifficulty.EASY },
        }),
        this.questionRepo.count({
          where: { difficulty: QuestionDifficulty.MEDIUM },
        }),
        this.questionRepo.count({
          where: { difficulty: QuestionDifficulty.HARD },
        }),
      ]);

    return { total, singleChoice, multipleChoice, easy, medium, hard };
  }
}
