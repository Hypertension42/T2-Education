import { MigrationInterface, QueryRunner, Table, TableIndex } from 'typeorm';

/**
 * 创建邮件验证码表
 * 用于存储邮箱验证码，支持登录、注册、重置密码等场景
 */
export class CreateMailVerificationCodesTable1765726039000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // 创建邮件验证码表
    await queryRunner.createTable(
      new Table({
        name: 'mail_verification_codes',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            default: 'uuid_generate_v4()',
          },
          {
            name: 'email',
            type: 'varchar',
            length: '255',
            comment: '邮箱地址',
          },
          {
            name: 'code',
            type: 'varchar',
            length: '6',
            comment: '验证码（6位数字）',
          },
          {
            name: 'purpose',
            type: 'enum',
            enum: ['login', 'register', 'reset_password'],
            comment: '验证码用途',
          },
          {
            name: 'expires_at',
            type: 'timestamp',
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
            onUpdate: 'CURRENT_TIMESTAMP',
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

    // 创建索引
    await queryRunner.createIndex(
      'mail_verification_codes',
      new TableIndex({
        name: 'IDX_mail_verification_codes_email',
        columnNames: ['email'],
      }),
    );

    await queryRunner.createIndex(
      'mail_verification_codes',
      new TableIndex({
        name: 'IDX_mail_verification_codes_purpose',
        columnNames: ['purpose'],
      }),
    );

    await queryRunner.createIndex(
      'mail_verification_codes',
      new TableIndex({
        name: 'IDX_mail_verification_codes_expires_at',
        columnNames: ['expires_at'],
      }),
    );

    await queryRunner.createIndex(
      'mail_verification_codes',
      new TableIndex({
        name: 'IDX_mail_verification_codes_verified',
        columnNames: ['verified'],
      }),
    );

    await queryRunner.createIndex(
      'mail_verification_codes',
      new TableIndex({
        name: 'IDX_mail_verification_codes_created_at',
        columnNames: ['created_at'],
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // 删除索引
    await queryRunner.dropIndex(
      'mail_verification_codes',
      'IDX_mail_verification_codes_created_at',
    );
    await queryRunner.dropIndex(
      'mail_verification_codes',
      'IDX_mail_verification_codes_verified',
    );
    await queryRunner.dropIndex(
      'mail_verification_codes',
      'IDX_mail_verification_codes_expires_at',
    );
    await queryRunner.dropIndex(
      'mail_verification_codes',
      'IDX_mail_verification_codes_purpose',
    );
    await queryRunner.dropIndex(
      'mail_verification_codes',
      'IDX_mail_verification_codes_email',
    );

    // 删除表
    await queryRunner.dropTable('mail_verification_codes');
  }
}
