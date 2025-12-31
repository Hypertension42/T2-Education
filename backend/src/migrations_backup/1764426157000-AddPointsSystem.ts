import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableIndex,
  TableForeignKey,
} from 'typeorm';

/**
 * 积分系统数据库迁移
 *
 * 包含:
 * 1. points_accounts 表 - 用户积分账户
 * 2. points_transactions 表 - 积分交易记录
 * 3. 索引和外键关系
 */
export class AddPointsSystem1764426157000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // 检查表是否已存在 (兼容已有数据库)
    const accountsTableExists = await queryRunner.hasTable('points_accounts');
    const transactionsTableExists = await queryRunner.hasTable(
      'points_transactions',
    );

    // 1. 创建积分账户表 (如果不存在)
    if (!accountsTableExists) {
      await queryRunner.createTable(
        new Table({
          name: 'points_accounts',
          columns: [
            {
              name: 'id',
              type: 'uuid',
              isPrimary: true,
              comment: '主键ID',
            },
            {
              name: 'user_id',
              type: 'uuid',
              isUnique: true,
              comment: '用户ID (唯一)',
            },
            {
              name: 'balance',
              type: 'int',
              default: 0,
              comment: '当前积分余额',
            },
            {
              name: 'total_earned',
              type: 'int',
              default: 0,
              comment: '累计获得积分',
            },
            {
              name: 'total_spent',
              type: 'int',
              default: 0,
              comment: '累计消费积分',
            },
            {
              name: 'created_at',
              type: 'timestamp',
              default: 'now()',
              comment: '创建时间',
            },
            {
              name: 'updated_at',
              type: 'timestamp',
              default: 'now()',
              comment: '更新时间',
            },
            {
              name: 'deleted_at',
              type: 'timestamp',
              isNullable: true,
              comment: '软删除时间',
            },
          ],
        }),
        true,
      );

      // 2. 为 points_accounts 创建索引
      await queryRunner.createIndex(
        'points_accounts',
        new TableIndex({
          name: 'IDX_points_accounts_user_id',
          columnNames: ['user_id'],
        }),
      );
    }

    // 3. 创建积分交易记录表 (如果不存在)
    if (!transactionsTableExists) {
      await queryRunner.createTable(
        new Table({
          name: 'points_transactions',
          columns: [
            {
              name: 'id',
              type: 'uuid',
              isPrimary: true,
              comment: '主键ID',
            },
            {
              name: 'user_id',
              type: 'uuid',
              comment: '用户ID',
            },
            {
              name: 'type',
              type: 'enum',
              enum: [
                'purchase',
                'answer',
                'ai_evaluation',
                'refund',
                'admin_adjust',
              ],
              comment: '交易类型 (购买|答题|AI评估|退款|管理员调整)',
            },
            {
              name: 'amount',
              type: 'int',
              comment: '交易金额 (正数=收入, 负数=支出)',
            },
            {
              name: 'balance',
              type: 'int',
              comment: '交易后余额',
            },
            {
              name: 'status',
              type: 'enum',
              enum: ['pending', 'success', 'failed'],
              default: "'success'",
              comment: '交易状态',
            },
            {
              name: 'description',
              type: 'text',
              isNullable: true,
              comment: '交易描述',
            },
            {
              name: 'related_id',
              type: 'uuid',
              isNullable: true,
              comment: '关联业务ID (答题ID/订单ID等)',
            },
            {
              name: 'created_at',
              type: 'timestamp',
              default: 'now()',
              comment: '创建时间',
            },
            {
              name: 'updated_at',
              type: 'timestamp',
              default: 'now()',
              comment: '更新时间',
            },
            {
              name: 'deleted_at',
              type: 'timestamp',
              isNullable: true,
              comment: '软删除时间',
            },
          ],
        }),
        true,
      );

      // 4. 为 points_transactions 创建复合索引
      await queryRunner.createIndex(
        'points_transactions',
        new TableIndex({
          name: 'IDX_points_transactions_user_created',
          columnNames: ['user_id', 'created_at'],
        }),
      );
    }

    // 5. 创建外键: points_accounts.user_id -> users.id (如果表刚创建或外键不存在)
    if (!accountsTableExists) {
      await queryRunner.createForeignKey(
        'points_accounts',
        new TableForeignKey({
          name: 'FK_points_accounts_user',
          columnNames: ['user_id'],
          referencedTableName: 'users',
          referencedColumnNames: ['id'],
          onDelete: 'CASCADE', // 用户删除时级联删除积分账户
          onUpdate: 'CASCADE',
        }),
      );
    }

    // 6. 创建外键: points_transactions.user_id -> users.id (如果表刚创建或外键不存在)
    if (!transactionsTableExists) {
      await queryRunner.createForeignKey(
        'points_transactions',
        new TableForeignKey({
          name: 'FK_points_transactions_user',
          columnNames: ['user_id'],
          referencedTableName: 'users',
          referencedColumnNames: ['id'],
          onDelete: 'CASCADE', // 用户删除时级联删除交易记录
          onUpdate: 'CASCADE',
        }),
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // 回滚顺序: 先删除外键 -> 再删除索引 -> 最后删除表

    // 1. 删除 points_transactions 外键
    await queryRunner.dropForeignKey(
      'points_transactions',
      'FK_points_transactions_user',
    );

    // 2. 删除 points_accounts 外键
    await queryRunner.dropForeignKey(
      'points_accounts',
      'FK_points_accounts_user',
    );

    // 3. 删除 points_transactions 索引
    await queryRunner.dropIndex(
      'points_transactions',
      'IDX_points_transactions_user_created',
    );

    // 4. 删除 points_accounts 索引
    await queryRunner.dropIndex(
      'points_accounts',
      'IDX_points_accounts_user_id',
    );

    // 5. 删除 points_transactions 表
    await queryRunner.dropTable('points_transactions');

    // 6. 删除 points_accounts 表
    await queryRunner.dropTable('points_accounts');
  }
}
