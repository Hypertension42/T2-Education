import {
  Injectable,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Subject } from '../../questions/entities/subject.entity';
import {
  QuerySubjectsDto,
  CreateSubjectDto,
  UpdateSubjectDto,
} from '../dto/admin-subject.dto';
import { PaginatedResponse } from '../interfaces/paginated-response.interface';

/**
 * 管理员科目服务
 * 提供科目管理 CRUD 操作
 */
@Injectable()
export class AdminSubjectsService {
  constructor(
    @InjectRepository(Subject)
    private readonly subjectRepo: Repository<Subject>,
  ) {}

  /**
   * 获取科目列表（分页）
   */
  async findAll(query: QuerySubjectsDto): Promise<PaginatedResponse<Subject>> {
    const { page = 1, limit = 20, search, isActive } = query;
    const skip = (page - 1) * limit;

    const queryBuilder = this.subjectRepo.createQueryBuilder('subject');

    if (search) {
      queryBuilder.andWhere(
        '(subject.name LIKE :search OR subject.description LIKE :search)',
        { search: `%${search}%` },
      );
    }

    if (isActive !== undefined) {
      queryBuilder.andWhere('subject.isActive = :isActive', { isActive });
    }

    queryBuilder.orderBy('subject.createdAt', 'DESC').skip(skip).take(limit);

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
   * 获取单个科目
   */
  async findOne(id: string): Promise<Subject> {
    const subject = await this.subjectRepo.findOne({ where: { id } });
    if (!subject) {
      throw new NotFoundException('科目不存在');
    }
    return subject;
  }

  /**
   * 创建科目
   */
  async create(dto: CreateSubjectDto): Promise<Subject> {
    // 检查科目名称是否已存在
    const existing = await this.subjectRepo.findOne({
      where: { name: dto.name },
    });
    if (existing) {
      throw new ConflictException('科目名称已存在');
    }

    const subject = this.subjectRepo.create({
      name: dto.name,
      description: dto.description || null,
      isActive: dto.isActive ?? true,
    });

    return this.subjectRepo.save(subject);
  }

  /**
   * 更新科目
   */
  async update(id: string, dto: UpdateSubjectDto): Promise<Subject> {
    const subject = await this.findOne(id);

    // 检查名称冲突
    if (dto.name && dto.name !== subject.name) {
      const existing = await this.subjectRepo.findOne({
        where: { name: dto.name },
      });
      if (existing) {
        throw new ConflictException('科目名称已存在');
      }
    }

    Object.assign(subject, dto);
    return this.subjectRepo.save(subject);
  }

  /**
   * 删除科目
   */
  async remove(id: string): Promise<void> {
    const subject = await this.findOne(id);

    // 检查是否有关联的题目
    if (subject.questionCount > 0) {
      throw new ConflictException(
        `该科目下有 ${subject.questionCount} 道题目，请先删除相关题目`,
      );
    }

    await this.subjectRepo.remove(subject);
  }

  /**
   * 获取科目统计
   */
  async getStats(): Promise<{
    total: number;
    active: number;
    inactive: number;
    totalQuestions: number;
  }> {
    const [total, active, inactive] = await Promise.all([
      this.subjectRepo.count(),
      this.subjectRepo.count({ where: { isActive: true } }),
      this.subjectRepo.count({ where: { isActive: false } }),
    ]);

    const result = await this.subjectRepo
      .createQueryBuilder('subject')
      .select('SUM(subject.questionCount)', 'totalQuestions')
      .getRawOne<{ totalQuestions: string | null }>();

    return {
      total,
      active,
      inactive,
      totalQuestions: parseInt(result?.totalQuestions || '0', 10),
    };
  }
}
