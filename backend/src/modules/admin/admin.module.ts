import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { User } from '../users/entities/user.entity';
import { Subject } from '../questions/entities/subject.entity';
import { Question } from '../questions/entities/question.entity';
import { KnowledgePoint } from '../questions/entities/knowledge-point.entity';
import { PointsPackage } from '../payment/entities/points-package.entity';
import {
  AdminUsersController,
  AdminSubjectsController,
  AdminQuestionsController,
  AdminKnowledgePointsController,
  AdminPackagesController,
  AdminPointsController,
  AdminDashboardController,
} from './controllers';
import {
  AdminUsersService,
  AdminSubjectsService,
  AdminQuestionsService,
  AdminKnowledgePointsService,
  AdminPackagesService,
  AdminPointsService,
  AdminDashboardService,
} from './services';
import { PointsModule } from '../points/points.module';

/**
 * 管理员模块
 * 提供后台管理功能
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      Subject,
      Question,
      KnowledgePoint,
      PointsPackage,
    ]),
    AuthModule,
    PointsModule,
  ],
  controllers: [
    AdminUsersController,
    AdminSubjectsController,
    AdminQuestionsController,
    AdminKnowledgePointsController,
    AdminPackagesController,
    AdminPointsController,
    AdminDashboardController,
  ],
  providers: [
    AdminUsersService,
    AdminSubjectsService,
    AdminQuestionsService,
    AdminKnowledgePointsService,
    AdminPackagesService,
    AdminPointsService,
    AdminDashboardService,
  ],
})
export class AdminModule {}
