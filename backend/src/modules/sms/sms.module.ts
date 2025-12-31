import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { SmsVerificationCode } from './entities/sms-verification-code.entity';
import { SmsService } from './sms.service';
import { SmsVerificationService } from './sms-verification.service';
import { SmsController } from './sms.controller';

/**
 * 短信验证码模块
 * 提供短信验证码的发送、验证和管理功能
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([SmsVerificationCode]),
    ScheduleModule.forRoot(), // 启用定时任务（清理过期验证码）
  ],
  controllers: [SmsController],
  providers: [SmsService, SmsVerificationService],
  exports: [SmsVerificationService], // 导出供 Auth 模块使用
})
export class SmsModule {}
