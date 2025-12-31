import 'dotenv/config';
import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { v7 as uuidv7 } from 'uuid';

/**
 * 创建测试用户脚本
 * 用户名: zjh
 * 邮箱: 123456789098@163.com
 * 密码: 123456
 */

const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  username: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD || 'password',
  database: process.env.DB_DATABASE || 't2_education',
  entities: ['src/modules/**/entities/*.entity.ts'],
  synchronize: false,
});

async function createTestUser() {
  try {
    console.log('🔗 连接数据库...');
    await AppDataSource.initialize();
    console.log('✅ 数据库连接成功\n');

    const queryRunner = AppDataSource.createQueryRunner();
    await queryRunner.connect();

    // 检查用户是否已存在
    console.log('🔍 检查用户是否已存在...');
    const existingUser = (await queryRunner.query(
      `SELECT * FROM users WHERE username = $1 OR email = $2`,
      ['zjh', '123456789098@163.com'],
    )) as unknown[];

    if (existingUser.length > 0) {
      console.log('⚠️  用户已存在，删除旧用户...');
      await queryRunner.query(`DELETE FROM users WHERE username = $1`, ['zjh']);
      console.log('✅ 旧用户已删除\n');
    }

    // 创建新用户
    console.log('👤 创建测试用户...');
    const userId = uuidv7();
    const hashedPassword = await bcrypt.hash('123456', 10);

    await queryRunner.startTransaction();
    try {
      // 1. 创建用户
      await queryRunner.query(
        `INSERT INTO users (id, username, email, password, role, status, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())`,
        [
          userId,
          'zjh',
          '123456789098@163.com',
          hashedPassword,
          'student',
          'active',
        ],
      );
      console.log('   ✅ 用户创建成功');

      // 2. 创建积分账户
      const accountId = uuidv7();
      await queryRunner.query(
        `INSERT INTO points_accounts (id, user_id, balance, total_earned, total_spent, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, NOW(), NOW())`,
        [accountId, userId, 100, 100, 0], // 初始赠送 100 积分
      );
      console.log('   ✅ 积分账户创建成功（初始余额: 100）');

      // 3. 记录积分交易
      const transactionId = uuidv7();
      await queryRunner.query(
        `INSERT INTO points_transactions (id, user_id, type, amount, balance, status, description, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())`,
        [
          transactionId,
          userId,
          'admin_adjust',
          100,
          100,
          'success',
          '注册赠送积分',
        ],
      );
      console.log('   ✅ 积分交易记录创建成功\n');

      await queryRunner.commitTransaction();

      console.log('🎉 测试用户创建完成！\n');
      console.log('📋 用户信息：');
      console.log('   用户名: zjh');
      console.log('   邮箱:   123456789098@163.com');
      console.log('   密码:   123456');
      console.log('   积分:   100');
      console.log('   角色:   student');
      console.log('   状态:   active\n');
      console.log('💡 现在可以使用此账户登录测试！');
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }

    await AppDataSource.destroy();
    process.exit(0);
  } catch (error) {
    console.error('❌ 创建测试用户失败:', error);
    process.exit(1);
  }
}

createTestUser().catch((err: unknown) => {
  console.error('Unhandled error:', err);
  process.exit(1);
});
