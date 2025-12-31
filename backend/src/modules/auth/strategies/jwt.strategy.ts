import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { UsersService } from '../../users/users.service';
import { UserRole } from '../../users/entities/user.entity';

/**
 * JWT Payload 接口
 */
export interface JwtPayload {
  sub: string; // userId
  username: string;
  role: UserRole; // 用户角色
}

/**
 * 请求中的用户信息（挂载到 req.user）
 */
export interface RequestUser {
  id: string;
  username: string;
  role: UserRole;
}

/**
 * JWT 策略
 * 用于验证 Bearer Token
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly configService: ConfigService,
    private readonly usersService: UsersService,
  ) {
    const secret = configService.get<string>('JWT_SECRET');
    if (!secret) {
      throw new Error('JWT_SECRET 环境变量未配置');
    }

    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: secret,
    });
  }

  /**
   * 验证 JWT payload，返回用户信息挂载到 req.user
   * 角色信息直接从 JWT 获取，避免每次请求查询数据库
   */
  async validate(payload: JwtPayload): Promise<RequestUser> {
    // 验证用户是否仍然存在（可选：生产环境可考虑缓存）
    const user = await this.usersService.findById(payload.sub);
    if (!user) {
      throw new UnauthorizedException('用户不存在');
    }
    // 使用 JWT 中的 role，但如果数据库中 role 发生变化则以数据库为准
    return { id: user.id, username: user.username, role: user.role };
  }
}
