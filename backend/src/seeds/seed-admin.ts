/**
 * 管理员账号种子脚本
 * 运行方式: npx ts-node -r tsconfig-paths/register src/seeds/seed-admin.ts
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

// 管理员账号配置
const ADMIN_CONFIG = {
  username: 'admin',
  email: 'admin@t2education.com',
  password: 'Admin@123456', // 请在生产环境中修改此密码
  fullName: '系统管理员',
};

async function seed() {
  console.log('🌱 开始创建管理员账号...');

  const dataSource = new DataSource({
    type: 'postgres',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432'),
    username: process.env.DB_USERNAME || 'postgres',
    password: process.env.DB_PASSWORD || 'password',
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
      where: { username: ADMIN_CONFIG.username },
    });

    if (existingByUsername) {
      console.log(`⏭️  用户名 "${ADMIN_CONFIG.username}" 已存在`);

      // 如果存在但不是管理员，升级为管理员
      if (existingByUsername.role !== UserRole.ADMIN) {
        existingByUsername.role = UserRole.ADMIN;
        await userRepo.save(existingByUsername);
        console.log(`✅ 已将用户 "${ADMIN_CONFIG.username}" 升级为管理员`);
      } else {
        console.log(`ℹ️  用户 "${ADMIN_CONFIG.username}" 已是管理员`);
      }
      return;
    }

    // 检查邮箱是否已存在
    const existingByEmail = await userRepo.findOne({
      where: { email: ADMIN_CONFIG.email },
    });

    if (existingByEmail) {
      console.log(`⏭️  邮箱 "${ADMIN_CONFIG.email}" 已被使用`);
      return;
    }

    // 加密密码
    const hashedPassword = await bcrypt.hash(ADMIN_CONFIG.password, 10);

    // 创建管理员用户
    const admin = userRepo.create({
      id: IdGenerator.generate(),
      username: ADMIN_CONFIG.username,
      email: ADMIN_CONFIG.email,
      password: hashedPassword,
      role: UserRole.ADMIN,
      status: UserStatus.ACTIVE,
      fullName: ADMIN_CONFIG.fullName,
    });

    await userRepo.save(admin);

    console.log('\n🎉 管理员账号创建成功！');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`📧 用户名: ${ADMIN_CONFIG.username}`);
    console.log(`📧 邮箱:   ${ADMIN_CONFIG.email}`);
    console.log(`🔑 密码:   ${ADMIN_CONFIG.password}`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('⚠️  请在生产环境中及时修改默认密码！');
  } catch (error) {
    console.error('❌ 创建失败:', error);
    throw error;
  } finally {
    await dataSource.destroy();
  }
}

seed().catch((error) => {
  console.error(error);
  process.exit(1);
});
