import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { PointsService } from '../../points/points.service';
import { TransactionType } from '../../points/entities/points-transaction.entity';
import {
  GiftPointsDto,
  DeductPointsDto,
  UserPointsInfoDto,
} from '../dto/admin-points.dto';

/**
 * 管理员积分管理服务
 */
@Injectable()
export class AdminPointsService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    private readonly pointsService: PointsService,
  ) {}

  /**
   * 赠送积分
   */
  async giftPoints(dto: GiftPointsDto): Promise<UserPointsInfoDto> {
    // 1. 验证用户存在
    const user = await this.userRepo.findOne({ where: { id: dto.userId } });
    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    // 2. 调用积分服务充值
    const description = dto.reason || '管理员赠送积分';
    const account = await this.pointsService.recharge(
      dto.userId,
      dto.amount,
      TransactionType.ADMIN_ADJUST,
      undefined,
      description,
    );

    // 3. 返回更新后的积分信息
    return {
      userId: user.id,
      username: user.username,
      balance: account.balance,
      totalEarned: account.totalEarned,
      totalSpent: account.totalSpent,
    };
  }

  /**
   * 扣除积分
   */
  async deductPoints(dto: DeductPointsDto): Promise<UserPointsInfoDto> {
    // 1. 验证用户存在
    const user = await this.userRepo.findOne({ where: { id: dto.userId } });
    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    // 2. 检查余额是否充足
    const hasBalance = await this.pointsService.checkBalance(
      dto.userId,
      dto.amount,
    );
    if (!hasBalance) {
      throw new BadRequestException('用户积分不足');
    }

    // 3. 调用积分服务扣除
    const description = dto.reason || '管理员扣除积分';
    const account = await this.pointsService.deduct(
      dto.userId,
      dto.amount,
      TransactionType.ADMIN_ADJUST,
      undefined,
      description,
    );

    // 4. 返回更新后的积分信息
    return {
      userId: user.id,
      username: user.username,
      balance: account.balance,
      totalEarned: account.totalEarned,
      totalSpent: account.totalSpent,
    };
  }

  /**
   * 查询用户积分信息
   */
  async getUserPoints(userId: string): Promise<UserPointsInfoDto> {
    // 1. 验证用户存在
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    // 2. 获取积分账户
    const account = await this.pointsService.getAccount(userId);

    return {
      userId: user.id,
      username: user.username,
      balance: account.balance,
      totalEarned: account.totalEarned,
      totalSpent: account.totalSpent,
    };
  }
}
