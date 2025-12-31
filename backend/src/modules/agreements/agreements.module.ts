import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Agreement, UserAgreementSignature } from './entities';
import { AgreementsService } from './agreements.service';
import { AgreementsController } from './agreements.controller';
import { AgreementsAdminController } from './agreements-admin.controller';
import { AgreementSeederService } from './services/agreement-seeder.service';

/**
 * 协议模块
 * 提供协议管理和签署功能
 */
@Module({
  imports: [TypeOrmModule.forFeature([Agreement, UserAgreementSignature])],
  controllers: [AgreementsController, AgreementsAdminController],
  providers: [AgreementsService, AgreementSeederService],
  exports: [AgreementsService], // 导出供 AuthModule 使用
})
export class AgreementsModule {}
