import {
  Injectable,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindOptionsWhere } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User, UserRole, UserStatus } from '../../users/entities/user.entity';
import {
  QueryUsersDto,
  CreateUserDto,
  UpdateUserDto,
} from '../dto/admin-user.dto';
import { PaginatedResponse } from '../interfaces/paginated-response.interface';

/**
 * 管理员用户服务
 * 提供用户管理 CRUD 操作
 */
@Injectable()
export class AdminUsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  /**
   * 获取用户列表（分页）
   */
  async findAll(query: QueryUsersDto): Promise<PaginatedResponse<User>> {
    const { page = 1, limit = 20, search, role, status } = query;
    const skip = (page - 1) * limit;

    const where: FindOptionsWhere<User> = {};

    if (role) {
      where.role = role;
    }

    if (status) {
      where.status = status;
    }

    // 构建查询
    const queryBuilder = this.userRepo.createQueryBuilder('user');

    if (search) {
      queryBuilder.andWhere(
        '(user.username LIKE :search OR user.email LIKE :search OR user.fullName LIKE :search)',
        { search: `%${search}%` },
      );
    }

    if (role) {
      queryBuilder.andWhere('user.role = :role', { role });
    }

    if (status) {
      queryBuilder.andWhere('user.status = :status', { status });
    }

    queryBuilder.orderBy('user.createdAt', 'DESC').skip(skip).take(limit);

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
   * 获取单个用户
   */
  async findOne(id: string): Promise<User> {
    const user = await this.userRepo.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException('用户不存在');
    }
    return user;
  }

  /**
   * 创建用户
   */
  async create(dto: CreateUserDto): Promise<User> {
    // 检查用户名是否已存在
    const existingUsername = await this.userRepo.findOne({
      where: { username: dto.username },
    });
    if (existingUsername) {
      throw new ConflictException('用户名已存在');
    }

    // 检查邮箱是否已存在
    const existingEmail = await this.userRepo.findOne({
      where: { email: dto.email },
    });
    if (existingEmail) {
      throw new ConflictException('邮箱已被注册');
    }

    // 密码加密
    const hashedPassword = await bcrypt.hash(dto.password, 10);

    const user = this.userRepo.create({
      username: dto.username,
      email: dto.email,
      password: hashedPassword,
      role: dto.role || UserRole.STUDENT,
      fullName: dto.fullName || null,
    });

    return this.userRepo.save(user);
  }

  /**
   * 更新用户
   */
  async update(id: string, dto: UpdateUserDto): Promise<User> {
    const user = await this.findOne(id);

    // 检查用户名冲突
    if (dto.username && dto.username !== user.username) {
      const existingUsername = await this.userRepo.findOne({
        where: { username: dto.username },
      });
      if (existingUsername) {
        throw new ConflictException('用户名已存在');
      }
    }

    // 检查邮箱冲突
    if (dto.email && dto.email !== user.email) {
      const existingEmail = await this.userRepo.findOne({
        where: { email: dto.email },
      });
      if (existingEmail) {
        throw new ConflictException('邮箱已被注册');
      }
    }

    // 如果更新密码，需要加密
    if (dto.password) {
      dto.password = await bcrypt.hash(dto.password, 10);
    }

    Object.assign(user, dto);
    return this.userRepo.save(user);
  }

  /**
   * 删除用户
   */
  async remove(id: string): Promise<void> {
    const user = await this.findOne(id);
    await this.userRepo.remove(user);
  }

  /**
   * 批量更新用户状态
   */
  async updateStatus(ids: string[], status: UserStatus): Promise<void> {
    await this.userRepo.update(ids, { status });
  }

  /**
   * 获取用户统计信息
   */
  async getStats(): Promise<{
    total: number;
    active: number;
    inactive: number;
    banned: number;
    admins: number;
    students: number;
  }> {
    const [total, active, inactive, banned, admins, students] =
      await Promise.all([
        this.userRepo.count(),
        this.userRepo.count({ where: { status: UserStatus.ACTIVE } }),
        this.userRepo.count({ where: { status: UserStatus.INACTIVE } }),
        this.userRepo.count({ where: { status: UserStatus.BANNED } }),
        this.userRepo.count({ where: { role: UserRole.ADMIN } }),
        this.userRepo.count({ where: { role: UserRole.STUDENT } }),
      ]);

    return { total, active, inactive, banned, admins, students };
  }
}
