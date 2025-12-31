import { DataSource } from 'typeorm';
import * as dotenv from 'dotenv';

// 加载环境变量
dotenv.config();

/**
 * TypeORM CLI 数据源配置
 * 用于 migration 命令
 */
export const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  username: process.env.DB_USERNAME || 'postgres',
  password: String(process.env.DB_PASSWORD || ''),
  database: process.env.DB_DATABASE || 't2_education',
  entities: ['src/**/*.entity.ts'],
  migrations: ['src/migrations/*.ts'],
  // 🚨 安全：禁用自动同步，使用 Migration 管理数据库结构
  synchronize: false,
});
