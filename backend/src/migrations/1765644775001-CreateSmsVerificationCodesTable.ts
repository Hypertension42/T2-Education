import { MigrationInterface, QueryRunner, Table, TableIndex } from 'typeorm';

/**
 * 创建短信验证码表
 * 用于存储和验证手机验证码
 */
export class CreateSmsVerificationCodesTable1765644775001 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // 检查表是否已存在
    const tableExists = await queryRunner.hasTable('sms_verification_codes');

    if (!tableExists) {
      // 创建短信验证码表
      await queryRunner.createTable(
        new Table({
          name: 'sms_verification_codes',
          columns: [
            {
              name: 'id',
              type: 'uuid',
              isPrimary: true,
              default: 'uuid_generate_v4()',
              comment: '主键ID',
            },
            {
              name: 'phone',
              type: 'varchar',
              length: '20',
              isNullable: false,
              comment: '手机号',
            },
            {
              name: 'code',
              type: 'varchar',
              length: '6',
              isNullable: false,
              comment: '验证码（6位数字）',
            },
            {
              name: 'purpose',
              type: 'varchar',
              length: '20',
              isNullable: false,
              comment: '用途（login/register/reset_password）',
            },
            {
              name: 'expires_at',
              type: 'timestamp',
              isNullable: false,
              comment: '过期时间',
            },
            {
              name: 'verified',
              type: 'boolean',
              default: false,
              comment: '是否已验证',
            },
            {
              name: 'verified_at',
              type: 'timestamp',
              isNullable: true,
              comment: '验证时间',
            },
            {
              name: 'ip_address',
              type: 'varchar',
              length: '45',
              isNullable: true,
              comment: '请求IP地址',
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
        true, // skipIfExists
      );

      // 创建索引：phone 索引（查询某手机号的验证码）
      await queryRunner.createIndex(
        'sms_verification_codes',
        new TableIndex({
          name: 'IDX_sms_verification_codes_phone',
          columnNames: ['phone'],
        }),
      );

      // 创建索引：purpose 索引（按用途查询）
      await queryRunner.createIndex(
        'sms_verification_codes',
        new TableIndex({
          name: 'IDX_sms_verification_codes_purpose',
          columnNames: ['purpose'],
        }),
      );

      // 创建索引：verified 索引（查询未验证的验证码）
      await queryRunner.createIndex(
        'sms_verification_codes',
        new TableIndex({
          name: 'IDX_sms_verification_codes_verified',
          columnNames: ['verified'],
        }),
      );

      // 创建索引：expires_at 索引（清理过期验证码）
      await queryRunner.createIndex(
        'sms_verification_codes',
        new TableIndex({
          name: 'IDX_sms_verification_codes_expires_at',
          columnNames: ['expires_at'],
        }),
      );

      // 创建复合索引：phone + purpose + verified（查询特定手机号和用途的未验证验证码）
      await queryRunner.createIndex(
        'sms_verification_codes',
        new TableIndex({
          name: 'IDX_sms_verification_codes_phone_purpose_verified',
          columnNames: ['phone', 'purpose', 'verified'],
        }),
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // 删除索引
    await queryRunner.dropIndex(
      'sms_verification_codes',
      'IDX_sms_verification_codes_phone_purpose_verified',
    );
    await queryRunner.dropIndex(
      'sms_verification_codes',
      'IDX_sms_verification_codes_expires_at',
    );
    await queryRunner.dropIndex(
      'sms_verification_codes',
      'IDX_sms_verification_codes_verified',
    );
    await queryRunner.dropIndex(
      'sms_verification_codes',
      'IDX_sms_verification_codes_purpose',
    );
    await queryRunner.dropIndex(
      'sms_verification_codes',
      'IDX_sms_verification_codes_phone',
    );

    // 删除表
    await queryRunner.dropTable('sms_verification_codes');
  }
}
