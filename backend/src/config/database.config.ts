import { ConfigService } from '@nestjs/config';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';

/**
 * 获取 TypeORM 数据库配置
 * @param configService 配置服务
 * @returns TypeORM 配置选项
 */
export const getDatabaseConfig = (
  configService: ConfigService,
): TypeOrmModuleOptions => {
  const isProduction = configService.get<string>('NODE_ENV') === 'production';

  return {
    type: 'postgres',
    host: configService.get<string>('DB_HOST', 'localhost'),
    port: configService.get<number>('DB_PORT', 5432),
    username: configService.get<string>('DB_USERNAME', 'postgres'),
    password: configService.get<string>('DB_PASSWORD', ''),
    database: configService.get<string>('DB_DATABASE', 't2_education'),
    // 🔧 Webpack 打包模式：使用 autoLoadEntities 自动加载实体
    autoLoadEntities: true,
    // 🚨 安全：生产环境禁用自动同步，必须使用 Migration
    synchronize: !isProduction,
    // 生产环境自动运行 Migration
    migrationsRun: isProduction,
    logging: configService.get<string>('NODE_ENV') === 'development',
  };
};
