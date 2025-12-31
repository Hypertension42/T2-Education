/**
 * 重置管理员密码脚本
 */
import 'dotenv/config';
import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';

interface UpdateResult {
  username: string;
  email: string;
}

const NEW_PASSWORD = 'Admin@123456'; // 新密码

const dataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  username: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD || 'password',
  database: process.env.DB_DATABASE || 't2_education',
});

async function resetPassword() {
  await dataSource.initialize();
  console.log('✅ 数据库连接成功\n');

  // 加密新密码
  const hashedPassword = await bcrypt.hash(NEW_PASSWORD, 10);

  // 更新管理员密码
  const result: UpdateResult[] = await dataSource.query(
    `UPDATE users SET password = $1, updated_at = NOW() WHERE username = 'admin' RETURNING username, email`,
    [hashedPassword],
  );

  if (result.length === 0) {
    console.log('❌ 未找到用户名为 admin 的账号');
  } else {
    console.log('🎉 密码重置成功！');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`📧 用户名: ${result[0].username}`);
    console.log(`📧 邮箱:   ${result[0].email}`);
    console.log(`🔑 新密码: ${NEW_PASSWORD}`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  }

  await dataSource.destroy();
}

resetPassword().catch((err) => {
  console.error('重置失败:', err);
  process.exit(1);
});
