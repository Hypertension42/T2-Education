import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);

  // 全局路由前缀
  app.setGlobalPrefix('api');

  // 安全头部
  app.use(helmet());

  // CORS 配置
  const corsOrigins =
    configService.get<string>('CORS_ORIGINS')?.split(',') || [];
  const isDevelopment = configService.get<string>('NODE_ENV') === 'development';

  app.enableCors({
    origin: isDevelopment ? true : corsOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  // 全局验证管道
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // 剥离 DTO 中未定义的属性
      forbidNonWhitelisted: true, // 拒绝包含未知属性的请求
      transform: true, // 自动类型转换
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // Swagger API 文档（非生产环境）
  if (configService.get<string>('NODE_ENV') !== 'production') {
    const config = new DocumentBuilder()
      .setTitle('T2 Education API')
      .setDescription('T2 Education 后端 API 文档')
      .setVersion('1.0')
      .addBearerAuth()
      .build();
    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api-docs', app, document);
  }

  const port = configService.get<number>('APP_PORT', 3000);
  await app.listen(port);
  console.log(`Application running on port ${port}`);
}

bootstrap().catch((error) => {
  console.error('Application startup failed:', error);
  process.exit(1);
});
