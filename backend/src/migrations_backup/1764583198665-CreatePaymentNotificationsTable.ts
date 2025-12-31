import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableIndex,
  TableForeignKey,
} from 'typeorm';

/**
 * 创建支付回调日志表
 * 用于记录微信支付回调的原始数据，便于排查问题和防重放攻击
 */
export class CreatePaymentNotificationsTable1764583198665 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'payment_notifications',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            default: 'gen_random_uuid()',
            comment: '主键ID',
          },
          {
            name: 'order_id',
            type: 'uuid',
            isNullable: false,
            comment: '关联的订单ID',
          },
          {
            name: 'notification_type',
            type: 'varchar',
            length: '20',
            isNullable: false,
            comment: '通知类型：payment（支付）/refund（退款）',
          },
          {
            name: 'raw_data',
            type: 'jsonb',
            isNullable: false,
            comment: '微信回调的原始数据（完整保存）',
          },
          {
            name: 'signature',
            type: 'varchar',
            length: '512',
            isNullable: true,
            comment: '签名信息',
          },
          {
            name: 'is_verified',
            type: 'boolean',
            default: false,
            comment: '签名是否验证通过',
          },
          {
            name: 'is_processed',
            type: 'boolean',
            default: false,
            comment: '是否已处理（幂等性控制）',
          },
          {
            name: 'processed_at',
            type: 'timestamp',
            isNullable: true,
            comment: '处理时间',
          },
          {
            name: 'error_message',
            type: 'text',
            isNullable: true,
            comment: '处理失败的错误信息',
          },
          {
            name: 'created_at',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
            comment: '创建时间（回调接收时间）',
          },
        ],
      }),
      true,
    );

    // 创建索引：快速查询订单的回调记录
    await queryRunner.createIndex(
      'payment_notifications',
      new TableIndex({
        name: 'idx_payment_notifications_order_id',
        columnNames: ['order_id'],
      }),
    );

    // 创建外键
    await queryRunner.createForeignKey(
      'payment_notifications',
      new TableForeignKey({
        name: 'fk_payment_notifications_order',
        columnNames: ['order_id'],
        referencedTableName: 'payment_orders',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // 先删除外键
    await queryRunner.dropForeignKey(
      'payment_notifications',
      'fk_payment_notifications_order',
    );

    // 删除索引
    await queryRunner.dropIndex(
      'payment_notifications',
      'idx_payment_notifications_order_id',
    );

    // 删除表
    await queryRunner.dropTable('payment_notifications');
  }
}
