import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * 初始化协议数据
 * 插入三个必需的协议：用户服务协议、隐私政策、付费服务协议
 */
export class SeedAgreements1733328000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      INSERT INTO agreements
        (id, code, title, content, version, is_required, is_active, published_at, created_at, updated_at)
      VALUES
        -- 用户服务协议
        (
          '0ccbc3ac-454c-4821-bdbe-b3d673291468',
          'user_service',
          'T2 Education 用户服务协议',
          '<h2>T2 Education 用户服务协议</h2><p><strong>版本号：</strong>1.0.0</p><p><strong>生效日期：</strong>2024年1月1日</p><p>欢迎使用 T2 Education 平台...</p>',
          '1.0.0',
          true,
          true,
          now(),
          now(),
          now()
        ),

        -- 隐私政策
        (
          'deccadad-dbc7-4ebb-91c5-094b432a72e3',
          'privacy_policy',
          'T2 Education 隐私政策',
          '<h2>T2 Education 隐私政策</h2><p><strong>版本号：</strong>1.0.0</p><p><strong>生效日期：</strong>2024年1月1日</p><p>我们重视您的隐私...</p>',
          '1.0.0',
          true,
          true,
          now(),
          now(),
          now()
        ),

        -- 付费服务协议
        (
          'a56fe145-056d-4963-8c7d-cb09c403293a',
          'payment_service',
          'T2 Education 付费服务协议',
          '<h2>T2 Education 付费服务协议</h2><p><strong>版本号：</strong>1.0.0</p><p><strong>生效日期：</strong>2024年1月1日</p><p>本平台提供的积分为虚拟商品...</p>',
          '1.0.0',
          true,
          true,
          now(),
          now(),
          now()
        )
      ON CONFLICT (code, version) DO NOTHING
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // 删除所有协议数据
    await queryRunner.query(`DELETE FROM agreements`);
  }
}
