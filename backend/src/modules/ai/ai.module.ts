import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AiService } from './ai.service';
import { AiController } from './ai.controller';
import { AiEvaluation } from './entities/ai-evaluation.entity';
import { ExamSession } from '../exam/entities/exam-session.entity';
import { ExamAnswer } from '../exam/entities/exam-answer.entity';
import { WrongQuestion } from '../questions/entities/wrong-question.entity';
import { Question } from '../questions/entities/question.entity';
import { Subject } from '../questions/entities/subject.entity';
import { PointsModule } from '../points/points.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      AiEvaluation,
      ExamSession,
      ExamAnswer,
      WrongQuestion,
      Question,
      Subject,
    ]),
    PointsModule,
  ],
  controllers: [AiController],
  providers: [AiService],
  exports: [AiService],
})
export class AiModule {}
