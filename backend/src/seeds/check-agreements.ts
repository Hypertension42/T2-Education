/**
 * 检查协议数据
 */
import 'dotenv/config';
import { DataSource } from 'typeorm';

async function check() {
  const dataSource = new DataSource({
    type: 'postgres',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432'),
    username: process.env.DB_USERNAME || 'postgres',
    password: process.env.DB_PASSWORD || 'password',
    database: process.env.DB_DATABASE || 't2_education',
  });

  await dataSource.initialize();

  // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
  const result = await dataSource.query(`
    SELECT code, title, version, LENGTH(content) as content_length, is_active, published_at
    FROM agreements
    ORDER BY code
  `);

  console.log('📋 现有协议数据：');
  console.table(result);

  await dataSource.destroy();
}

check().catch(console.error);
