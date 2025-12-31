import {
  MigrationInterface,
  QueryRunner,
  TableColumn,
  TableIndex,
} from 'typeorm';

/**
 * 添加手机号字段到 users 表
 * 支持手机号登录功能
 */
export class AddPhoneToUsers1765644418000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // 检查 phone 列是否已存在
    const table = await queryRunner.getTable('users');
    const phoneColumn = table?.findColumnByName('phone');

    if (!phoneColumn) {
      // 添加 phone 字段
      await queryRunner.addColumn(
        'users',
        new TableColumn({
          name: 'phone',
          type: 'varchar',
          length: '20',
          isNullable: true,
          isUnique: true,
          comment: '手机号',
        }),
      );

      // 创建 phone 索引
      await queryRunner.createIndex(
        'users',
        new TableIndex({
          name: 'IDX_users_phone',
          columnNames: ['phone'],
        }),
      );
    }

    // 检查 phone_verified 列是否已存在
    const phoneVerifiedColumn = table?.findColumnByName('phone_verified');

    if (!phoneVerifiedColumn) {
      // 添加 phone_verified 字段
      await queryRunner.addColumn(
        'users',
        new TableColumn({
          name: 'phone_verified',
          type: 'boolean',
          default: false,
          comment: '手机号是否已验证',
        }),
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // 删除索引
    const table = await queryRunner.getTable('users');
    const phoneIndex = table?.indices.find(
      (index) => index.name === 'IDX_users_phone',
    );

    if (phoneIndex) {
      await queryRunner.dropIndex('users', 'IDX_users_phone');
    }

    // 删除字段
    const phoneColumn = table?.findColumnByName('phone');
    if (phoneColumn) {
      await queryRunner.dropColumn('users', 'phone');
    }

    const phoneVerifiedColumn = table?.findColumnByName('phone_verified');
    if (phoneVerifiedColumn) {
      await queryRunner.dropColumn('users', 'phone_verified');
    }
  }
}
