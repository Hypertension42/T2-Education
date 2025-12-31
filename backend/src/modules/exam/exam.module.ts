import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ExamSession } from './entities/exam-session.entity';
import { ExamAnswer } from './entities/exam-answer.entity';
import { Question } from '../questions/entities/question.entity';
import { Subject } from '../questions/entities/subject.entity';
import { WrongQuestion } from '../questions/entities/wrong-question.entity';
import { ExamService } from './exam.service';
import { ExamController } from './exam.controller';
import { PointsModule } from '../points/points.module';
import { QuestionsModule } from '../questions/questions.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ExamSession,
      ExamAnswer,
      Question,
      Subject,
      WrongQuestion,
    ]),
    PointsModule,
    QuestionsModule,
  ],
  controllers: [ExamController],
  providers: [ExamService],
  exports: [ExamService],
})
export class ExamModule {}
