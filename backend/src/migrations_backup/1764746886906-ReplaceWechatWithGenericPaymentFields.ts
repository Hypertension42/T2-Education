import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

/**
 * Migration: 替换微信支付专用字段为通用支付字段
 * 日期: 2025-01-03
 * 原因: 从微信支付切换到云梦智联支付平台
 */
export class ReplaceWechatWithGenericPaymentFields1764746886906 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. 删除旧的微信支付专用字段
    await queryRunner.dropColumn('payment_orders', 'wechat_prepay_id');
    await queryRunner.dropColumn('payment_orders', 'wechat_code_url');
    await queryRunner.dropColumn('payment_orders', 'wechat_transaction_id');

    // 2. 添加通用支付字段
    await queryRunner.addColumn(
      'payment_orders',
      new TableColumn({
        name: 'third_party_order_no',
        type: 'varchar',
        length: '64',
        isNullable: true,
        comment: '第三方支付平台订单号',
      }),
    );

    await queryRunner.addColumn(
      'payment_orders',
      new TableColumn({
        name: 'payment_url',
        type: 'text',
        isNullable: true,
        comment: '支付跳转URL',
      }),
    );

    await queryRunner.addColumn(
      'payment_orders',
      new TableColumn({
        name: 'qrcode_url',
        type: 'text',
        isNullable: true,
        comment: '支付二维码URL',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // 1. 删除通用支付字段
    await queryRunner.dropColumn('payment_orders', 'third_party_order_no');
    await queryRunner.dropColumn('payment_orders', 'payment_url');
    await queryRunner.dropColumn('payment_orders', 'qrcode_url');

    // 2. 恢复微信支付专用字段
    await queryRunner.addColumn(
      'payment_orders',
      new TableColumn({
        name: 'wechat_prepay_id',
        type: 'varchar',
        length: '64',
        isNullable: true,
        comment: '微信预支付ID',
      }),
    );

    await queryRunner.addColumn(
      'payment_orders',
      new TableColumn({
        name: 'wechat_code_url',
        type: 'text',
        isNullable: true,
        comment: '微信支付二维码URL',
      }),
    );

    await queryRunner.addColumn(
      'payment_orders',
      new TableColumn({
        name: 'wechat_transaction_id',
        type: 'varchar',
        length: '64',
        isNullable: true,
        comment: '微信交易号',
      }),
    );
  }
}
