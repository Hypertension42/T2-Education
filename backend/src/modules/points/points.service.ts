import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, QueryRunner } from 'typeorm';
import { PointsAccount } from './entities/points-account.entity';
import {
  PointsTransaction,
  TransactionType,
  TransactionStatus,
} from './entities/points-transaction.entity';

/**
 * 积分服务
 * 核心职责：积分账户管理、积分扣除、积分充值、交易记录
 */
@Injectable()
export class PointsService {
  constructor(
    @InjectRepository(PointsAccount)
    private readonly accountRepo: Repository<PointsAccount>,
    @InjectRepository(PointsTransaction)
    private readonly transactionRepo: Repository<PointsTransaction>,
    private readonly dataSource: DataSource,
  ) {}

  /**
   * 创建积分账户（用户注册时调用）
   */
  async createAccount(
    userId: string,
    initialBalance = 0,
    queryRunner?: QueryRunner,
  ): Promise<PointsAccount> {
    const account = this.accountRepo.create({
      userId,
      balance: initialBalance,
      totalEarned: initialBalance,
      totalSpent: 0,
    });

    if (queryRunner) {
      return queryRunner.manager.save(PointsAccount, account);
    }
    return this.accountRepo.save(account);
  }

  /**
   * 获取用户积分账户
   */
  async getAccount(userId: string): Promise<PointsAccount> {
    const account = await this.accountRepo.findOne({ where: { userId } });
    if (!account) {
      throw new NotFoundException('积分账户不存在');
    }
    return account;
  }

  /**
   * 检查余额是否充足
   */
  async checkBalance(userId: string, amount: number): Promise<boolean> {
    const account = await this.getAccount(userId);
    return account.balance >= amount;
  }

  /**
   * 扣除积分（事务）
   * 用于答题、AI评估等消费场景
   */
  async deduct(
    userId: string,
    amount: number,
    type: TransactionType,
    relatedId?: string,
    description?: string,
  ): Promise<PointsAccount> {
    return this.dataSource.transaction(async (manager) => {
      // 1. 查询账户并锁行（悲观锁，防止并发问题）
      const account = await manager.findOne(PointsAccount, {
        where: { userId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!account) {
        throw new NotFoundException('积分账户不存在');
      }

      // 2. 检查余额
      if (account.balance < amount) {
        throw new BadRequestException(
          `积分不足，当前余额：${account.balance}，需要：${amount}`,
        );
      }

      // 3. 扣除积分
      account.balance -= amount;
      account.totalSpent += amount;
      await manager.save(PointsAccount, account);

      // 4. 记录交易
      const transaction = manager.create(PointsTransaction, {
        userId,
        type,
        amount: -amount, // 负数表示支出
        balance: account.balance,
        status: TransactionStatus.SUCCESS,
        description: description || `${this.getTypeLabel(type)}消费`,
        relatedId,
      });
      await manager.save(PointsTransaction, transaction);

      return account;
    });
  }

  /**
   * 充值积分（事务）
   * 用于购买积分、管理员调整等场景
   */
  async recharge(
    userId: string,
    amount: number,
    type: TransactionType,
    relatedId?: string,
    description?: string,
  ): Promise<PointsAccount> {
    return this.dataSource.transaction(async (manager) => {
      // 1. 查询账户并锁行
      const account = await manager.findOne(PointsAccount, {
        where: { userId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!account) {
        throw new NotFoundException('积分账户不存在');
      }

      // 2. 充值积分
      account.balance += amount;
      account.totalEarned += amount;
      await manager.save(PointsAccount, account);

      // 3. 记录交易
      const transaction = manager.create(PointsTransaction, {
        userId,
        type,
        amount, // 正数表示收入
        balance: account.balance,
        status: TransactionStatus.SUCCESS,
        description: description || `${this.getTypeLabel(type)}充值`,
        relatedId,
      });
      await manager.save(PointsTransaction, transaction);

      return account;
    });
  }

  /**
   * 获取交易记录
   */
  async getTransactions(
    userId: string,
    page = 1,
    limit = 20,
  ): Promise<{ data: PointsTransaction[]; total: number }> {
    const [data, total] = await this.transactionRepo.findAndCount({
      where: { userId },
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return { data, total };
  }

  /**
   * 获取交易类型中文标签
   */
  private getTypeLabel(type: TransactionType): string {
    const labels: Record<TransactionType, string> = {
      [TransactionType.PURCHASE]: '购买',
      [TransactionType.ANSWER]: '答题',
      [TransactionType.AI_EVALUATION]: 'AI评估',
      [TransactionType.REFUND]: '退款',
      [TransactionType.ADMIN_ADJUST]: '管理员调整',
    };
    return labels[type] || '未知';
  }
}
