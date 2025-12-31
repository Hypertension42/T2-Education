import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { UserRole } from '../../users/entities/user.entity';

/**
 * 管理员守卫
 * 检查用户是否具有管理员权限
 * 注意：需要配合 JwtAuthGuard 使用，确保 req.user 已存在
 */
@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const { user } = context
      .switchToHttp()
      .getRequest<{ user?: { role: UserRole } }>();

    if (!user) {
      // 没有用户信息，说明 JWT 验证失败或未配置 JwtAuthGuard
      return false;
    }

    if (user.role !== UserRole.ADMIN) {
      throw new ForbiddenException('权限不足，需要管理员权限');
    }

    return true;
  }
}
