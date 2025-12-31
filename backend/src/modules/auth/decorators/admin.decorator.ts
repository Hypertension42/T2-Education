import { applyDecorators, UseGuards } from '@nestjs/common';
import { JwtAuthGuard, AdminGuard } from '../guards';

/**
 * Admin 装饰器
 * 组合 JWT 验证 + 管理员权限验证
 * 使用方式：@Admin() 标记控制器或方法
 *
 * @example
 * // 应用到整个控制器
 * @Controller('admin/users')
 * @Admin()
 * export class AdminUsersController {}
 *
 * // 或应用到单个方法
 * @Get()
 * @Admin()
 * findAll() {}
 */
export function Admin() {
  return applyDecorators(UseGuards(JwtAuthGuard, AdminGuard));
}
