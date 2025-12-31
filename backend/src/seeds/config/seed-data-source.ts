/**
 * 种子数据共享数据源配置
 * 提供统一的数据库连接，避免每个 seeder 重复创建连接
 */
import 'dotenv/config';
import { DataSource } from 'typeorm';

// 导入所有实体
import { User } from '../../modules/users/entities/user.entity';
import { Subject } from '../../modules/questions/entities/subject.entity';
import { Question } from '../../modules/questions/entities/question.entity';
import { KnowledgePoint } from '../../modules/questions/entities/knowledge-point.entity';
import { Agreement } from '../../modules/agreements/entities/agreement.entity';
import { PointsPackage } from '../../modules/payment/entities/points-package.entity';
import { PointsAccount } from '../../modules/points/entities/points-account.entity';
import { PointsTransaction } from '../../modules/points/entities/points-transaction.entity';

// 所有实体列表
export const entities = [
  User,
  Subject,
  Question,
  KnowledgePoint,
  Agreement,
  PointsPackage,
  PointsAccount,
  PointsTransaction,
];

// 创建共享数据源
export const seedDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  username: process.env.DB_USERNAME || 'postgres',
  password: String(process.env.DB_PASSWORD || ''),
  database: process.env.DB_DATABASE || 't2_education',
  entities,
  synchronize: false,
  logging: process.env.NODE_ENV === 'development',
});

/**
 * 初始化数据源
 */
export async function initializeDataSource(): Promise<DataSource> {
  if (!seedDataSource.isInitialized) {
    await seedDataSource.initialize();
    console.log('✅ 数据库连接成功');
  }
  return seedDataSource;
}

/**
 * 关闭数据源
 */
export async function closeDataSource(): Promise<void> {
  if (seedDataSource.isInitialized) {
    await seedDataSource.destroy();
    console.log('✅ 数据库连接已关闭');
  }
}
