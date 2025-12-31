import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThanOrEqual } from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Question } from '../../questions/entities/question.entity';
import { Subject } from '../../questions/entities/subject.entity';

@Injectable()
export class AdminDashboardService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Question)
    private readonly questionRepository: Repository<Question>,
    @InjectRepository(Subject)
    private readonly subjectRepository: Repository<Subject>,
  ) {}

  /**
   * 获取仪表盘统计数据
   */
  async getDashboardStats() {
    // 获取今日开始时间
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // 并行查询所有统计数据
    const [
      totalUsers,
      totalQuestions,
      totalSubjects,
      todayNewUsers,
      activeSubjects,
    ] = await Promise.all([
      // 总用户数
      this.userRepository.count(),
      // 题库总数
      this.questionRepository.count(),
      // 科目总数
      this.subjectRepository.count(),
      // 今日新增用户
      this.userRepository.count({
        where: {
          createdAt: MoreThanOrEqual(today),
        },
      }),
      // 已启用科目数
      this.subjectRepository.count({
        where: { isActive: true },
      }),
    ]);

    return {
      totalUsers,
      totalQuestions,
      totalSubjects,
      todayNewUsers,
      activeSubjects,
    };
  }

  /**
   * 获取最近活动
   */
  async getRecentActivity() {
    // 最近注册的用户
    const recentUsers = await this.userRepository.find({
      order: { createdAt: 'DESC' },
      take: 5,
      select: ['id', 'username', 'email', 'createdAt'],
    });

    return {
      recentUsers,
    };
  }
}
