import 'dotenv/config';
import { DataSource } from 'typeorm';

const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  username: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD || 'password',
  database: process.env.DB_DATABASE || 't2_education',
});

async function verify() {
  await AppDataSource.initialize();

  // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
  const user = await AppDataSource.query(`
    SELECT u.username, u.email, u.role, u.status,
           pa.balance, pa.total_earned, pa.total_spent
    FROM users u
    LEFT JOIN points_accounts pa ON pa.user_id = u.id
    WHERE u.username = 'zjh'
  `);

  console.log('\n✅ 用户数据验证：');
  console.table(user);

  await AppDataSource.destroy();
  process.exit(0);
}

verify().catch((err: unknown) => {
  console.error('Verification failed:', err);
  process.exit(1);
});
