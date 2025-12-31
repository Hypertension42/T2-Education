import { createParamDecorator, ExecutionContext } from '@nestjs/common';

/**
 * 获取当前用户装饰器
 * 从 request.user 中提取用户信息（由 JwtStrategy.validate 设置）
 *
 * 用法：
 * @CurrentUser() user: RequestUser - 获取完整用户对象 { id, username, role }
 * @CurrentUser('id') userId: string - 获取用户ID
 * @CurrentUser('role') role: UserRole - 获取用户角色
 */
export const CurrentUser = createParamDecorator(
  (data: string | undefined, ctx: ExecutionContext) => {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const request = ctx.switchToHttp().getRequest();
    // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-assignment
    const user = request.user;

    // eslint-disable-next-line @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-member-access
    return data ? user?.[data] : user;
  },
);
