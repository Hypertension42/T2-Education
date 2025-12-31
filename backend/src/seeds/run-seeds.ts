/**
 * 种子数据统一执行入口
 *
 * 运行方式:
 *   npm run seed         # 执行核心种子数据（适用于所有环境）
 *   npm run seed:dev     # 执行所有种子数据（包括示例题目，仅开发环境）
 *
 * 或直接运行:
 *   npx ts-node -r tsconfig-paths/register src/seeds/run-seeds.ts
 *   npx ts-node -r tsconfig-paths/register src/seeds/run-seeds.ts --dev
 */
import 'dotenv/config';
import * as bcrypt from 'bcrypt';
import {
  initializeDataSource,
  closeDataSource,
  seedDataSource,
} from './config/seed-data-source';
import {
  User,
  UserRole,
  UserStatus,
} from '../modules/users/entities/user.entity';
import { Subject } from '../modules/questions/entities/subject.entity';
import { Question } from '../modules/questions/entities/question.entity';
import { KnowledgePoint } from '../modules/questions/entities/knowledge-point.entity';
import { PointsPackage } from '../modules/payment/entities/points-package.entity';
import { IdGenerator } from '../shared/utils';

// 导入各个 seeder
import { seedSubjects } from './data/subjects.seed';
import { seedPointsPackages } from './data/points-packages.seed';
import { seedKnowledgePoints } from './data/knowledge-points.seed';
import { seedQuestions } from './data/questions.seed';

// 管理员配置
const ADMIN_CONFIG = {
  username: 'admin',
  email: 'admin@t2education.com',
  password: 'Admin@123456',
  fullName: '系统管理员',
};

/**
 * 创建管理员账号（幂等）
 */
async function seedAdmin(): Promise<void> {
  console.log('\n👤 开始创建管理员账号...');

  const userRepo = seedDataSource.getRepository(User);

  // 检查是否已存在
  const existing = await userRepo.findOne({
    where: { username: ADMIN_CONFIG.username },
  });

  if (existing) {
    if (existing.role !== UserRole.ADMIN) {
      existing.role = UserRole.ADMIN;
      await userRepo.save(existing);
      console.log(`   ✅ 已将用户 "${ADMIN_CONFIG.username}" 升级为管理员`);
    } else {
      console.log(`   ⏭️  管理员账号已存在: ${ADMIN_CONFIG.username}`);
    }
    return;
  }

  // 创建新管理员
  const hashedPassword = await bcrypt.hash(ADMIN_CONFIG.password, 10);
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
  console.log('   ✅ 管理员账号创建成功');
  console.log(`      用户名: ${ADMIN_CONFIG.username}`);
  console.log(`      密码:   ${ADMIN_CONFIG.password}`);
  console.log('      ⚠️  请在生产环境中修改默认密码！');
}

/**
 * 主执行函数
 */
async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const isDev =
    args.includes('--dev') || process.env.NODE_ENV === 'development';

  console.log(
    '╔════════════════════════════════════════════════════════════════╗',
  );
  console.log(
    '║               🌱 T2 Education 种子数据初始化                    ║',
  );
  console.log(
    '╠════════════════════════════════════════════════════════════════╣',
  );
  console.log(
    `║  环境模式: ${isDev ? '开发环境 (包含示例题目)' : '生产环境 (仅核心数据)'}                          `,
  );
  console.log(
    '╚════════════════════════════════════════════════════════════════╝',
  );

  try {
    // 初始化数据库连接
    await initializeDataSource();

    // 获取仓库
    const subjectRepo = seedDataSource.getRepository(Subject);
    const questionRepo = seedDataSource.getRepository(Question);
    const knowledgePointRepo = seedDataSource.getRepository(KnowledgePoint);
    const pointsPackageRepo = seedDataSource.getRepository(PointsPackage);

    // 1. 创建管理员
    await seedAdmin();

    // 2. 创建科目
    const subjectMap = await seedSubjects(subjectRepo);

    // 3. 创建积分套餐
    await seedPointsPackages(pointsPackageRepo);

    // 4. 创建知识点
    await seedKnowledgePoints(knowledgePointRepo, subjectMap);

    // 5. 创建示例题目（仅开发环境）
    if (isDev) {
      await seedQuestions(questionRepo, subjectRepo, subjectMap);
    } else {
      console.log('\n📝 跳过示例题目（生产环境）');
    }

    // 完成
    console.log(
      '\n╔════════════════════════════════════════════════════════════════╗',
    );
    console.log(
      '║               ✅ 种子数据初始化完成！                           ║',
    );
    console.log(
      '╚════════════════════════════════════════════════════════════════╝',
    );
  } catch (error) {
    console.error('\n❌ 种子数据初始化失败:', error);
    throw error;
  } finally {
    await closeDataSource();
  }
}

// 执行
main().catch((error) => {
  console.error(error);
  process.exit(1);
});
