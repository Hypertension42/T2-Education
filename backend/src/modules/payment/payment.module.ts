import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PointsPackage, PaymentOrder } from './entities';
import { PaymentService } from './payment.service';
import { PaymentController } from './payment.controller';
import { CloudDreamPayService } from './clouddream-pay.service';
import { PointsModule } from '../points/points.module';
import { OrdersModule } from '../orders/orders.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([PointsPackage, PaymentOrder]),
    PointsModule,
    OrdersModule,
  ],
  controllers: [PaymentController],
  providers: [PaymentService, CloudDreamPayService],
  exports: [PaymentService],
})
export class PaymentModule {}
