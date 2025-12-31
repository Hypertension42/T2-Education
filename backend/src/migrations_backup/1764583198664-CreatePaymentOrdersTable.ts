import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableIndex,
  TableForeignKey,
} from 'typeorm';

/**
 * 创建支付订单表
 * 用于记录用户购买积分的订单信息
 */
export class CreatePaymentOrdersTable1764583198664 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'payment_orders',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            default: 'gen_random_uuid()',
            comment: '主键ID',
          },
          {
            name: 'order_no',
            type: 'varchar',
            length: '64',
            isUnique: true,
            isNullable: false,
            comment: '订单号（唯一）',
          },
          {
            name: 'user_id',
            type: 'uuid',
            isNullable: false,
            comment: '用户ID',
          },
          {
            name: 'package_id',
            type: 'uuid',
            isNullable: false,
            comment: '套餐ID',
          },
          {
            name: 'package_snapshot',
            type: 'jsonb',
            isNullable: false,
            comment: '套餐快照（防止套餐修改影响历史订单）',
          },
          {
            name: 'amount',
            type: 'decimal',
            precision: 10,
            scale: 2,
            isNullable: false,
            comment: '应付金额（元）',
          },
          {
            name: 'points',
            type: 'int',
            isNullable: false,
            comment: '积分数量',
          },
          {
            name: 'is_first_charge',
            type: 'boolean',
            default: false,
            comment: '是否首充订单',
          },
          {
            name: 'payment_method',
            type: 'varchar',
            length: '20',
            isNullable: false,
            comment: '支付方式：wechat/alipay',
          },
          {
            name: 'payment_type',
            type: 'varchar',
            length: '20',
            isNullable: false,
            comment: '支付类型：NATIVE（扫码）/JSAPI（小程序）/H5',
          },
          {
            name: 'status',
            type: 'varchar',
            length: '20',
            isNullable: false,
            comment: '订单状态：pending/paid/cancelled/expired/refunded',
          },
          {
            name: 'wechat_prepay_id',
            type: 'varchar',
            length: '64',
            isNullable: true,
            comment: '微信预支付ID',
          },
          {
            name: 'wechat_code_url',
            type: 'text',
            isNullable: true,
            comment: '微信支付二维码URL',
          },
          {
            name: 'wechat_transaction_id',
            type: 'varchar',
            length: '64',
            isNullable: true,
            comment: '微信交易号',
          },
          {
            name: 'paid_at',
            type: 'timestamp',
            isNullable: true,
            comment: '支付完成时间',
          },
          {
            name: 'expired_at',
            type: 'timestamp',
            isNullable: false,
            comment: '订单过期时间（创建后15分钟）',
          },
          {
            name: 'cancelled_at',
            type: 'timestamp',
            isNullable: true,
            comment: '取消时间',
          },
          {
            name: 'refunded_at',
            type: 'timestamp',
            isNullable: true,
            comment: '退款时间',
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

    // 创建索引
    await queryRunner.createIndex(
      'payment_orders',
      new TableIndex({
        name: 'idx_payment_orders_user_id',
        columnNames: ['user_id'],
      }),
    );

    await queryRunner.createIndex(
      'payment_orders',
      new TableIndex({
        name: 'idx_payment_orders_status',
        columnNames: ['status'],
      }),
    );

    await queryRunner.createIndex(
      'payment_orders',
      new TableIndex({
        name: 'idx_payment_orders_created_at',
        columnNames: ['created_at'],
      }),
    );

    // 创建外键
    await queryRunner.createForeignKey(
      'payment_orders',
      new TableForeignKey({
        name: 'fk_payment_orders_user',
        columnNames: ['user_id'],
        referencedTableName: 'users',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
    );

    await queryRunner.createForeignKey(
      'payment_orders',
      new TableForeignKey({
        name: 'fk_payment_orders_package',
        columnNames: ['package_id'],
        referencedTableName: 'points_packages',
        referencedColumnNames: ['id'],
        onDelete: 'RESTRICT',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // 先删除外键
    await queryRunner.dropForeignKey(
      'payment_orders',
      'fk_payment_orders_package',
    );
    await queryRunner.dropForeignKey(
      'payment_orders',
      'fk_payment_orders_user',
    );

    // 删除索引
    await queryRunner.dropIndex(
      'payment_orders',
      'idx_payment_orders_created_at',
    );
    await queryRunner.dropIndex('payment_orders', 'idx_payment_orders_status');
    await queryRunner.dropIndex('payment_orders', 'idx_payment_orders_user_id');

    // 删除表
    await queryRunner.dropTable('payment_orders');
  }
}
