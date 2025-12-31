import {
  Injectable,
  ConflictException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from './entities/user.entity';
import { UpdateProfileDto, ChangePasswordDto } from './dto';

/**
 * 用户服务
 * 提供用户 CRUD 操作
 */
@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  /**
   * 根据用户名查找用户（含密码字段，用于登录验证）
   */
  async findByUsernameWithPassword(username: string): Promise<User | null> {
    return this.userRepo
      .createQueryBuilder('user')
      .addSelect('user.password')
      .where('user.username = :username', { username })
      .getOne();
  }

  /**
   * 根据用户名查找用户
   */
  async findByUsername(username: string): Promise<User | null> {
    return this.userRepo.findOne({ where: { username } });
  }

  /**
   * 根据邮箱查找用户
   */
  async findByEmail(email: string): Promise<User | null> {
    return this.userRepo.findOne({ where: { email } });
  }

  /**
   * 根据 ID 查找用户
   */
  async findById(id: string): Promise<User | null> {
    return this.userRepo.findOne({ where: { id } });
  }

  /**
   * 根据手机号查找用户
   */
  async findByPhone(phone: string): Promise<User | null> {
    return this.userRepo.findOne({ where: { phone } });
  }

  /**
   * 创建用户
   * @returns 创建的用户（不含密码）
   */
  async create(data: {
    username: string;
    email: string;
    password: string;
  }): Promise<User> {
    // 检查用户名是否已存在
    const existingUsername = await this.findByUsername(data.username);
    if (existingUsername) {
      throw new ConflictException('用户名已存在');
    }

    // 检查邮箱是否已存在
    const existingEmail = await this.findByEmail(data.email);
    if (existingEmail) {
      throw new ConflictException('邮箱已被注册');
    }

    // 密码加密
    const hashedPassword = await bcrypt.hash(data.password, 12);

    const user = this.userRepo.create({
      username: data.username,
      email: data.email,
      password: hashedPassword,
    });

    return this.userRepo.save(user);
  }

  /**
   * 验证密码
   */
  async validatePassword(
    plainPassword: string,
    hashedPassword: string,
  ): Promise<boolean> {
    return bcrypt.compare(plainPassword, hashedPassword);
  }

  /**
   * 更新最后登录时间
   */
  async updateLastLogin(userId: string): Promise<void> {
    await this.userRepo.update(userId, { lastLoginAt: new Date() });
  }

  /**
   * 根据 ID 获取用户（不存在则抛出异常）
   */
  async getById(id: string): Promise<User> {
    const user = await this.findById(id);
    if (!user) {
      throw new NotFoundException('用户不存在');
    }
    return user;
  }

  /**
   * 更新用户资料
   */
  async updateProfile(userId: string, dto: UpdateProfileDto): Promise<User> {
    const user = await this.getById(userId);

    if (dto.fullName !== undefined) {
      user.fullName = dto.fullName || null;
    }
    if (dto.avatar !== undefined) {
      user.avatar = dto.avatar || null;
    }

    return this.userRepo.save(user);
  }

  /**
   * 修改密码
   */
  async changePassword(userId: string, dto: ChangePasswordDto): Promise<void> {
    // 获取用户（含密码字段）
    const user = await this.userRepo
      .createQueryBuilder('user')
      .addSelect('user.password')
      .where('user.id = :userId', { userId })
      .getOne();

    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    // 验证当前密码
    const isPasswordValid = await this.validatePassword(
      dto.currentPassword,
      user.password,
    );
    if (!isPasswordValid) {
      throw new BadRequestException('当前密码错误');
    }

    // 加密新密码
    const hashedPassword = await bcrypt.hash(dto.newPassword, 12);

    // 更新密码
    await this.userRepo.update(userId, { password: hashedPassword });
  }

  /**
   * 获取用户统计信息
   */
  async getUserStats(userId: string): Promise<{
    createdAt: Date;
    lastLoginAt: Date | null;
  }> {
    const user = await this.getById(userId);
    return {
      createdAt: user.createdAt,
      lastLoginAt: user.lastLoginAt,
    };
  }

  /**
   * 标记手机号已验证
   */
  async markPhoneVerified(userId: string): Promise<void> {
    await this.userRepo.update(userId, { phoneVerified: true });
  }

  /**
   * 通过手机号创建用户（用于手机号登录时自动注册）
   * @param phone 手机号
   * @returns 创建的用户
   */
  async createByPhone(phone: string): Promise<User> {
    // 检查手机号是否已存在
    const existingPhone = await this.findByPhone(phone);
    if (existingPhone) {
      throw new ConflictException('该手机号已注册');
    }

    // 生成默认用户名和邮箱
    const username = `user_${phone.slice(-8)}_${Date.now().toString().slice(-6)}`;
    const email = `${phone}@temp.t2education.com`;

    // 生成随机密码（用户可以后续通过忘记密码功能重置）
    const randomPassword = Math.random().toString(36).slice(-12);
    const hashedPassword = await bcrypt.hash(randomPassword, 12);

    const user = this.userRepo.create({
      username,
      email,
      password: hashedPassword,
      phone,
      phoneVerified: true, // 通过验证码登录，手机号已验证
    });

    return this.userRepo.save(user);
  }

  /**
   * 更新密码（用于忘记密码场景，不需要验证当前密码）
   * @param userId 用户 ID
   * @param newPassword 新密码（明文）
   */
  async updatePassword(userId: string, newPassword: string): Promise<void> {
    // 检查用户是否存在
    const user = await this.findById(userId);
    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    // 加密新密码
    const hashedPassword = await bcrypt.hash(newPassword, 12);

    // 更新密码
    await this.userRepo.update(userId, { password: hashedPassword });
  }
}
