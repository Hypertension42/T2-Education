/**
 * 创建第二个管理员账号用于测试
 * 运行方式: npx ts-node -r tsconfig-paths/register src/seeds/create-admin2.ts
 */
import 'dotenv/config';
import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import {
  User,
  UserRole,
  UserStatus,
} from '../modules/users/entities/user.entity';
import { IdGenerator } from '../shared/utils';

// 第二个管理员账号配置
const ADMIN2_CONFIG = {
  username: 'admin2',
  email: 'admin2@t2education.com',
  password: 'Admin@123456',
  fullName: '系统管理员2',
};

async function createAdmin2() {
  console.log('🌱 开始创建第二个管理员账号...');

  const dataSource = new DataSource({
    type: 'postgres',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432'),
    username: process.env.DB_USERNAME || 'postgres',
    password: String(process.env.DB_PASSWORD || ''),
    database: process.env.DB_DATABASE || 't2_education',
    entities: [User],
    synchronize: false,
  });

  try {
    await dataSource.initialize();
    console.log('✅ 数据库连接成功');

    const userRepo = dataSource.getRepository(User);

    // 检查是否已存在同名用户
    const existingByUsername = await userRepo.findOne({
      where: { username: ADMIN2_CONFIG.username },
    });

    if (existingByUsername) {
      console.log(`⏭️  用户名 "${ADMIN2_CONFIG.username}" 已存在`);
      console.log('📋 账号信息:');
      console.log(`   用户名: ${existingByUsername.username}`);
      console.log(`   邮箱:   ${existingByUsername.email}`);
      console.log(`   角色:   ${existingByUsername.role}`);
      console.log(`   状态:   ${existingByUsername.status}`);
      console.log(`   密码:   ${ADMIN2_CONFIG.password}`);
      return;
    }

    // 检查邮箱是否已存在
    const existingByEmail = await userRepo.findOne({
      where: { email: ADMIN2_CONFIG.email },
    });

    if (existingByEmail) {
      console.log(`⏭️  邮箱 "${ADMIN2_CONFIG.email}" 已被使用`);
      return;
    }

    // 加密密码
    const hashedPassword = await bcrypt.hash(ADMIN2_CONFIG.password, 10);

    // 创建管理员用户
    const admin2 = userRepo.create({
      id: IdGenerator.generate(),
      username: ADMIN2_CONFIG.username,
      email: ADMIN2_CONFIG.email,
      password: hashedPassword,
      role: UserRole.ADMIN,
      status: UserStatus.ACTIVE,
      fullName: ADMIN2_CONFIG.fullName,
    });

    await userRepo.save(admin2);

    console.log('\n🎉 第二个管理员账号创建成功！');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`📧 用户名: ${ADMIN2_CONFIG.username}`);
    console.log(`📧 邮箱:   ${ADMIN2_CONFIG.email}`);
    console.log(`🔑 密码:   ${ADMIN2_CONFIG.password}`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  } catch (error) {
    console.error('❌ 创建失败:', error);
    throw error;
  } finally {
    await dataSource.destroy();
  }
}

createAdmin2().catch((error) => {
  console.error(error);
  process.exit(1);
});
