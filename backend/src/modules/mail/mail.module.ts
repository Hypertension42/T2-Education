import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MailService } from './mail.service';
import { MailVerificationService } from './mail-verification.service';
import { MailController } from './mail.controller';
import { MailVerificationCode } from './entities/mail-verification-code.entity';

@Module({
  imports: [TypeOrmModule.forFeature([MailVerificationCode])],
  controllers: [MailController],
  providers: [MailService, MailVerificationService],
  exports: [MailService, MailVerificationService],
})
export class MailModule {}
