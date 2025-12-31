import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule } from '@nestjs/throttler';
import { MulterModule } from '@nestjs/platform-express';
import * as multer from 'multer';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { getDatabaseConfig } from './config';
import { UsersModule } from './modules/users/users.module';
import { AuthModule } from './modules/auth/auth.module';
import { AgreementsModule } from './modules/agreements/agreements.module';
import { PointsModule } from './modules/points/points.module';
import { QuestionsModule } from './modules/questions/questions.module';
import { AiModule } from './modules/ai/ai.module';
import { AdminModule } from './modules/admin/admin.module';
import { OrdersModule } from './modules/orders/orders.module';
import { PaymentModule } from './modules/payment/payment.module';
import { ExamModule } from './modules/exam/exam.module';
import { SharedModule } from './shared/shared.module';
import { SmsModule } from './modules/sms/sms.module';
import { MailModule } from './modules/mail/mail.module';

@Module({
  imports: [
    // 全局配置模块
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    // 共享模块
    SharedModule,
    // 数据库连接
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: getDatabaseConfig,
    }),
    // 速率限制（60秒内最多100次请求）
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 100,
      },
    ]),
    // 文件上传模块（使用内存存储）
    MulterModule.register({
      storage: multer.memoryStorage(),
    }),
    // 业务模块
    UsersModule,
    AuthModule,
    AgreementsModule,
    PointsModule,
    QuestionsModule, // 包含试题导入功能
    AiModule,
    AdminModule,
    OrdersModule,
    PaymentModule,
    ExamModule, // 考试答题模块
    SmsModule, // 短信验证码模块
    MailModule, // 邮件验证码模块
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
