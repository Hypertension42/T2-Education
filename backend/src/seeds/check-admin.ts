/**
 * 检查管理员账号脚本
 */
import 'dotenv/config';
import { DataSource } from 'typeorm';

interface AdminQueryResult {
  id: string;
  username: string;
  email: string;
  role: string;
  status: string;
  full_name: string | null;
  created_at: Date;
}

interface StatsQueryResult {
  role: string;
  count: string;
}

const dataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  username: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD || 'password',
  database: process.env.DB_DATABASE || 't2_education',
});

async function checkAdmin() {
  await dataSource.initialize();
  console.log('✅ 数据库连接成功\n');

  // 查询所有管理员
  const admins: AdminQueryResult[] = await dataSource.query(`
    SELECT id, username, email, role, status, full_name, created_at
    FROM users
    WHERE role = 'admin'
  `);

  if (admins.length === 0) {
    console.log('❌ 没有找到管理员账号');
    console.log('\n提示：运行以下命令创建管理员：');
    console.log(
      'npx ts-node -r tsconfig-paths/register src/seeds/seed-admin.ts',
    );
  } else {
    console.log('📋 管理员账号列表：');
    console.table(admins);
  }

  // 查询所有用户统计
  const stats: StatsQueryResult[] = await dataSource.query(`
    SELECT role, COUNT(*) as count
    FROM users
    GROUP BY role
  `);
  console.log('\n📊 用户统计：');
  console.table(stats);

  await dataSource.destroy();
}

checkAdmin().catch((err) => {
  console.error('查询失败:', err);
  process.exit(1);
});
