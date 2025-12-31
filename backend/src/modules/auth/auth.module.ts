import { Module } from '@nestjs/common';
import { JwtModule, JwtModuleOptions } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { UsersModule } from '../users/users.module';
import { AgreementsModule } from '../agreements/agreements.module';
import { PointsModule } from '../points/points.module';
import { SmsModule } from '../sms/sms.module';
import { MailModule } from '../mail/mail.module';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { JwtStrategy } from './strategies';
import { JwtAuthGuard, RolesGuard, AdminGuard } from './guards';

/**
 * 认证模块
 * 提供用户认证和授权功能
 */
@Module({
  imports: [
    UsersModule,
    AgreementsModule,
    PointsModule,
    SmsModule,
    MailModule,
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService): JwtModuleOptions => {
        const secret = configService.get<string>('JWT_SECRET');
        if (!secret) {
          throw new Error('JWT_SECRET 环境变量未配置');
        }
        return {
          secret,
          signOptions: {
            // 默认 7 天过期，避免答题过程中 Token 失效
            expiresIn: configService.get('JWT_EXPIRES_IN') ?? '7d',
          },
        };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy, JwtAuthGuard, RolesGuard, AdminGuard],
  exports: [AuthService, JwtAuthGuard, RolesGuard, AdminGuard],
})
export class AuthModule {}
