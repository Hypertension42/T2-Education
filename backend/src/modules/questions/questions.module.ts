import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { QuestionsService } from './questions.service';
import { QuestionsController } from './questions.controller';
import { Question } from './entities/question.entity';
import { Answer } from './entities/answer.entity';
import { WrongQuestion } from './entities/wrong-question.entity';
import { Subject } from './entities/subject.entity';
import { KnowledgePoint } from './entities/knowledge-point.entity';
import { QuestionImportBatch } from './entities/question-import-batch.entity';
import { QuestionImportItem } from './entities/question-import-item.entity';
import { PointsModule } from '../points/points.module';
import { AuthModule } from '../auth/auth.module';
// 导入相关
import { QuestionImportController } from './controllers/question-import.controller';
import { QuestionImportService } from './services/question-import.service';
import { OcrService } from './services/ocr.service';
import { QuestionParserService } from './services/question-parser.service';
import { AiAnalysisService } from './services/ai-analysis.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Question,
      Answer,
      WrongQuestion,
      Subject,
      KnowledgePoint,
      QuestionImportBatch,
      QuestionImportItem,
    ]),
    PointsModule,
    AuthModule,
  ],
  controllers: [QuestionsController, QuestionImportController],
  providers: [
    QuestionsService,
    QuestionImportService,
    OcrService,
    QuestionParserService,
    AiAnalysisService,
  ],
  exports: [
    QuestionsService,
    QuestionImportService,
    OcrService,
    QuestionParserService,
    AiAnalysisService,
  ],
})
export class QuestionsModule {}
