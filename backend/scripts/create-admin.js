/**
 * 创建管理员账号脚本
 * 使用方式: node create-admin.js
 */

const bcrypt = require('bcrypt');
const { Client } = require('pg');
const { v7: uuidv7 } = require('uuid');
require('dotenv').config();

async function createAdmin() {
  const client = new Client({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432'),
    user: process.env.DB_USERNAME || 'postgres',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_DATABASE || 'workflow_db',
  });

  try {
    await client.connect();
    console.log('✅ 数据库连接成功');

    // 管理员信息
    const adminData = {
      username: 'admin',
      email: 'admin@t2education.com',
      password: 'admin123456', // 默认密码，建议首次登录后修改
    };

    // 检查管理员是否已存在
    const checkResult = await client.query(
      'SELECT id, username, role FROM users WHERE username = $1',
      [adminData.username]
    );

    if (checkResult.rows.length > 0) {
      const existingUser = checkResult.rows[0];
      if (existingUser.role === 'admin') {
        console.log('⚠️  管理员账号已存在');
        console.log(`   用户名: ${existingUser.username}`);
        console.log(`   ID: ${existingUser.id}`);
        return;
      } else {
        // 将现有用户升级为管理员
        await client.query(
          'UPDATE users SET role = $1 WHERE username = $2',
          ['admin', adminData.username]
        );
        console.log('✅ 已将现有用户升级为管理员');
        console.log(`   用户名: ${adminData.username}`);
        return;
      }
    }

    // 加密密码
    console.log('🔐 正在加密密码...');
    const hashedPassword = await bcrypt.hash(adminData.password, 12);

    // 生成 UUID
    const userId = uuidv7();

    // 插入管理员账号
    console.log('📝 正在创建管理员账号...');
    await client.query(
      `INSERT INTO users (id, username, email, password, role, status, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())`,
      [
        userId,
        adminData.username,
        adminData.email,
        hashedPassword,
        'admin',
        'active',
      ]
    );

    console.log('\n✅ 管理员账号创建成功！');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`📋 账号信息：`);
    console.log(`   用户名: ${adminData.username}`);
    console.log(`   邮箱: ${adminData.email}`);
    console.log(`   密码: ${adminData.password}`);
    console.log(`   角色: admin`);
    console.log(`   ID: ${userId}`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('\n⚠️  请妥善保管管理员账号信息！');
    console.log('💡 建议首次登录后立即修改密码\n');

  } catch (error) {
    console.error('❌ 创建管理员失败:', error.message);
    throw error;
  } finally {
    await client.end();
    console.log('🔌 数据库连接已关闭');
  }
}

// 执行脚本
createAdmin()
  .then(() => {
    console.log('\n✨ 脚本执行完成');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 脚本执行失败:', error);
    process.exit(1);
  });
