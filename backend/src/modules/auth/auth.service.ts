import { Injectable, UnauthorizedException, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';
import { UsersService } from '../users/users.service';
import { AgreementsService } from '../agreements/agreements.service';
import { PointsService } from '../points/points.service';
import { User, UserRole, UserStatus } from '../users/entities/user.entity';
import { RegisterDto, LoginDto, PhoneLoginDto, ResetPasswordDto } from './dto';
import { SmsVerificationService } from '../sms/sms-verification.service';
import { CodePurpose } from '../sms/entities/sms-verification-code.entity';
import { MailVerificationService } from '../mail/mail-verification.service';
import { CodePurpose as MailCodePurpose } from '../mail/entities/mail-verification-code.entity';
import { JwtPayload } from './strategies/jwt.strategy';
import { AgreementCode } from '../agreements/entities';

/**
 * 用户信息响应（不含密码和方法）
 */
export interface UserResponse {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  fullName: string | null;
  avatar: string | null;
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * 登录响应接口
 */
export interface LoginResponse {
  accessToken: string;
  user: UserResponse;
  requireAgreements?: AgreementCode[]; // 需要重新签署的协议
}

/**
 * 认证服务
 * 处理用户注册、登录、Token 管理
 */
@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly usersService: UsersService,
    private readonly agreementsService: AgreementsService,
    private readonly pointsService: PointsService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly dataSource: DataSource,
    private readonly smsVerificationService: SmsVerificationService,
    private readonly mailVerificationService: MailVerificationService,
  ) {}

  /**
   * 用户注册（事务：创建用户 + 签署协议 + 创建积分账户）
   */
  async register(
    dto: RegisterDto,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<UserResponse> {
    // 使用事务确保用户创建、协议签署和积分账户创建的原子性
    const result = await this.dataSource.transaction(async (manager) => {
      // 1. 创建用户
      const user = await this.usersService.create({
        username: dto.username,
        email: dto.email,
        password: dto.password,
      });

      // 2. 签署协议
      await this.agreementsService.signForRegistration(
        user.id,
        dto.agreementIds,
        ipAddress,
        userAgent,
        manager.queryRunner,
      );

      // 3. 创建积分账户（初始赠送1000积分，让新用户充分体验各种功能）
      await this.pointsService.createAccount(user.id, 1000);

      return user;
    });

    // 返回用户信息（不含密码）
    return {
      id: result.id,
      username: result.username,
      email: result.email,
      role: result.role,
      status: result.status,
      fullName: result.fullName,
      avatar: result.avatar,
      lastLoginAt: result.lastLoginAt,
      createdAt: result.createdAt,
      updatedAt: result.updatedAt,
    };
  }

  /**
   * 用户登录
   */
  async login(dto: LoginDto): Promise<LoginResponse> {
    this.logger.log(`[Login] 登录尝试: username=${dto.username}`);

    // 1. 查找用户（含密码字段）
    const user = await this.usersService.findByUsernameWithPassword(
      dto.username,
    );
    if (!user) {
      this.logger.warn(`[Login] 用户不存在: ${dto.username}`);
      throw new UnauthorizedException('用户名或密码错误');
    }

    this.logger.log(
      `[Login] 用户找到: id=${user.id}, role=${user.role}, status=${user.status}`,
    );

    // 2. 检查用户状态
    if (user.status !== UserStatus.ACTIVE) {
      this.logger.warn(`[Login] 用户状态异常: status=${user.status}`);
      throw new UnauthorizedException('账户已被禁用或未激活');
    }

    // 3. 验证密码
    const isPasswordValid = await this.usersService.validatePassword(
      dto.password,
      user.password,
    );
    this.logger.log(`[Login] 密码验证结果: ${isPasswordValid}`);
    if (!isPasswordValid) {
      this.logger.warn(`[Login] 密码验证失败: username=${dto.username}`);
      throw new UnauthorizedException('用户名或密码错误');
    }

    // 4. 检查是否需要重新签署协议（管理员不需要签署协议）
    let requireAgreements: AgreementCode[] = [];
    if (user.role !== UserRole.ADMIN) {
      requireAgreements = await this.agreementsService.getRequiredAgreements(
        user.id,
      );
    }

    // 5. 更新最后登录时间
    await this.usersService.updateLastLogin(user.id);

    // 6. 生成 JWT（包含 role 以避免后续请求查询数据库）
    const payload: JwtPayload = {
      sub: user.id,
      username: user.username,
      role: user.role,
    };
    const accessToken = this.jwtService.sign(payload);

    // 7. 构建响应
    const userResponse: UserResponse = {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      status: user.status,
      fullName: user.fullName,
      avatar: user.avatar,
      lastLoginAt: user.lastLoginAt,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };

    return {
      accessToken,
      user: userResponse,
      ...(requireAgreements.length > 0 && { requireAgreements }),
    };
  }

  /**
   * 获取当前用户信息
   */
  async getProfile(userId: string): Promise<UserResponse> {
    const user = await this.usersService.getById(userId);
    return {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      status: user.status,
      fullName: user.fullName,
      avatar: user.avatar,
      lastLoginAt: user.lastLoginAt,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }

  /**
   * 手机号验证码登录
   * 场景B：未注册用户自动创建账户
   */
  async loginWithPhone(dto: PhoneLoginDto): Promise<LoginResponse> {
    this.logger.log(`[PhoneLogin] 手机号登录尝试: phone=${dto.phone}`);

    // 1. 验证验证码
    const isValid = await this.smsVerificationService.verifyCode(
      dto.phone,
      dto.code,
      CodePurpose.LOGIN,
    );

    if (!isValid) {
      this.logger.warn(
        `[PhoneLogin] 验证码验证失败: phone=${dto.phone}, code=${dto.code}`,
      );
      throw new UnauthorizedException('验证码错误或已过期');
    }

    this.logger.log(`[PhoneLogin] 验证码验证成功: phone=${dto.phone}`);

    // 2. 查找用户（通过手机号）
    let user = await this.usersService.findByPhone(dto.phone);

    // 3. 如果用户不存在，自动创建新用户（场景B）
    if (!user) {
      this.logger.log(
        `[PhoneLogin] 用户不存在，自动创建新用户: phone=${dto.phone}`,
      );

      // 使用事务确保用户创建和积分账户创建的原子性
      user = await this.dataSource.transaction(async () => {
        // 创建用户
        const newUser = await this.usersService.createByPhone(dto.phone);

        // 创建积分账户（初始赠送1000积分）
        await this.pointsService.createAccount(newUser.id, 1000);

        this.logger.log(
          `[PhoneLogin] 新用户创建成功: userId=${newUser.id}, phone=${dto.phone}`,
        );

        return newUser;
      });
    } else {
      this.logger.log(
        `[PhoneLogin] 用户已存在: userId=${user.id}, phone=${dto.phone}`,
      );
    }

    // 4. 检查用户状态
    if (user.status !== UserStatus.ACTIVE) {
      this.logger.warn(
        `[PhoneLogin] 用户状态异常: userId=${user.id}, status=${user.status}`,
      );
      throw new UnauthorizedException('账户已被禁用或未激活');
    }

    // 5. 标记手机号已验证（如果尚未验证）
    if (!user.phoneVerified) {
      await this.usersService.markPhoneVerified(user.id);
      this.logger.log(`[PhoneLogin] 手机号已标记为已验证: userId=${user.id}`);
    }

    // 6. 检查是否需要重新签署协议（管理员不需要签署协议）
    let requireAgreements: AgreementCode[] = [];
    if (user.role !== UserRole.ADMIN) {
      requireAgreements = await this.agreementsService.getRequiredAgreements(
        user.id,
      );
    }

    // 7. 更新最后登录时间
    await this.usersService.updateLastLogin(user.id);

    // 8. 生成 JWT Token
    const payload: JwtPayload = {
      sub: user.id,
      username: user.username,
      role: user.role,
    };
    const accessToken = this.jwtService.sign(payload);

    // 9. 构建响应
    const userResponse: UserResponse = {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      status: user.status,
      fullName: user.fullName,
      avatar: user.avatar,
      lastLoginAt: user.lastLoginAt,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };

    this.logger.log(
      `[PhoneLogin] 登录成功: userId=${user.id}, phone=${dto.phone}`,
    );

    return {
      accessToken,
      user: userResponse,
      ...(requireAgreements.length > 0 && { requireAgreements }),
    };
  }

  /**
   * 重置密码（通过手机号或邮箱验证码）
   * 用户忘记密码时使用
   */
  async resetPassword(
    dto: ResetPasswordDto,
  ): Promise<{ success: boolean; message: string }> {
    // 0. 验证必须提供手机号或邮箱之一
    if (!dto.phone && !dto.email) {
      throw new UnauthorizedException('请提供手机号或邮箱');
    }

    const accountType = dto.phone ? 'phone' : 'email';
    const accountValue = dto.phone || dto.email;

    this.logger.log(
      `[ResetPassword] 重置密码尝试: ${accountType}=${accountValue}`,
    );

    // 1. 验证验证码（根据账号类型选择验证方式）
    let isValid = false;

    if (dto.phone) {
      // 手机号验证码
      isValid = await this.smsVerificationService.verifyCode(
        dto.phone,
        dto.code,
        CodePurpose.RESET_PASSWORD,
      );
    } else if (dto.email) {
      // 邮箱验证码
      isValid = await this.mailVerificationService.verifyCode(
        dto.email,
        dto.code,
        MailCodePurpose.RESET_PASSWORD,
      );
    }

    if (!isValid) {
      this.logger.warn(
        `[ResetPassword] 验证码验证失败: ${accountType}=${accountValue}, code=${dto.code}`,
      );
      throw new UnauthorizedException('验证码错误或已过期');
    }

    this.logger.log(
      `[ResetPassword] 验证码验证成功: ${accountType}=${accountValue}`,
    );

    // 2. 查找用户（通过手机号或邮箱）
    let user: User | null = null;

    if (dto.phone) {
      user = await this.usersService.findByPhone(dto.phone);
      if (!user) {
        this.logger.warn(`[ResetPassword] 用户不存在: phone=${dto.phone}`);
        throw new UnauthorizedException('该手机号未注册');
      }
    } else if (dto.email) {
      user = await this.usersService.findByEmail(dto.email);
      if (!user) {
        this.logger.warn(`[ResetPassword] 用户不存在: email=${dto.email}`);
        throw new UnauthorizedException('该邮箱未注册');
      }
    }

    // 确保 user 不为 null
    if (!user) {
      throw new UnauthorizedException('请提供手机号或邮箱');
    }

    this.logger.log(
      `[ResetPassword] 用户找到: userId=${user.id}, ${accountType}=${accountValue}`,
    );

    // 3. 检查用户状态
    if (user.status !== UserStatus.ACTIVE) {
      this.logger.warn(
        `[ResetPassword] 用户状态异常: userId=${user.id}, status=${user.status}`,
      );
      throw new UnauthorizedException('账户已被禁用或未激活');
    }

    // 4. 更新密码
    await this.usersService.updatePassword(user.id, dto.newPassword);

    this.logger.log(
      `[ResetPassword] 密码重置成功: userId=${user.id}, ${accountType}=${accountValue}`,
    );

    return {
      success: true,
      message: '密码重置成功，请使用新密码登录',
    };
  }
}
