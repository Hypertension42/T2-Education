import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableIndex,
  TableForeignKey,
} from 'typeorm';

/**
 * 创建退款记录表
 * 用于记录订单退款信息
 */
export class CreatePaymentRefundsTable1764583198666 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'payment_refunds',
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
            name: 'refund_no',
            type: 'varchar',
            length: '64',
            isUnique: true,
            isNullable: false,
            comment: '退款单号（唯一）',
          },
          {
            name: 'refund_amount',
            type: 'decimal',
            precision: 10,
            scale: 2,
            isNullable: false,
            comment: '退款金额（元）',
          },
          {
            name: 'refund_points',
            type: 'int',
            isNullable: false,
            comment: '退回的积分数量',
          },
          {
            name: 'reason',
            type: 'text',
            isNullable: true,
            comment: '退款原因',
          },
          {
            name: 'status',
            type: 'varchar',
            length: '20',
            isNullable: false,
            comment:
              '退款状态：pending（处理中）/success（成功）/failed（失败）',
          },
          {
            name: 'wechat_refund_id',
            type: 'varchar',
            length: '64',
            isNullable: true,
            comment: '微信退款单号',
          },
          {
            name: 'operator_id',
            type: 'uuid',
            isNullable: true,
            comment: '操作员ID（管理员）',
          },
          {
            name: 'created_at',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
            comment: '创建时间',
          },
          {
            name: 'updated_at',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
            onUpdate: 'CURRENT_TIMESTAMP',
            comment: '更新时间',
          },
        ],
      }),
      true,
    );

    // 创建索引：按订单查询退款记录
    await queryRunner.createIndex(
      'payment_refunds',
      new TableIndex({
        name: 'idx_payment_refunds_order_id',
        columnNames: ['order_id'],
      }),
    );

    // 创建索引：按状态查询
    await queryRunner.createIndex(
      'payment_refunds',
      new TableIndex({
        name: 'idx_payment_refunds_status',
        columnNames: ['status'],
      }),
    );

    // 创建外键：关联订单
    await queryRunner.createForeignKey(
      'payment_refunds',
      new TableForeignKey({
        name: 'fk_payment_refunds_order',
        columnNames: ['order_id'],
        referencedTableName: 'payment_orders',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
    );

    // 创建外键：关联操作员
    await queryRunner.createForeignKey(
      'payment_refunds',
      new TableForeignKey({
        name: 'fk_payment_refunds_operator',
        columnNames: ['operator_id'],
        referencedTableName: 'users',
        referencedColumnNames: ['id'],
        onDelete: 'SET NULL',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // 先删除外键
    await queryRunner.dropForeignKey(
      'payment_refunds',
      'fk_payment_refunds_operator',
    );
    await queryRunner.dropForeignKey(
      'payment_refunds',
      'fk_payment_refunds_order',
    );

    // 删除索引
    await queryRunner.dropIndex(
      'payment_refunds',
      'idx_payment_refunds_status',
    );
    await queryRunner.dropIndex(
      'payment_refunds',
      'idx_payment_refunds_order_id',
    );

    // 删除表
    await queryRunner.dropTable('payment_refunds');
  }
}
