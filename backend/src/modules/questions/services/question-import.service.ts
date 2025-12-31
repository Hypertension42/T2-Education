import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, In, EntityManager } from 'typeorm';
import {
  QuestionImportBatch,
  ImportSourceType,
  ImportBatchStatus,
} from '../entities/question-import-batch.entity';
import {
  QuestionImportItem,
  ImportItemStatus,
} from '../entities/question-import-item.entity';
import { Question, QuestionDifficulty } from '../entities/question.entity';
import { Subject } from '../entities/subject.entity';
import { KnowledgePoint } from '../entities/knowledge-point.entity';
import { FileStorageService } from '../../../shared/services/file-storage.service';
import {
  AiAnalysisService,
  SubjectClassification,
} from './ai-analysis.service';
import {
  CreateTextImportDto,
  QueryImportBatchesDto,
  UpdateImportBatchDto,
  UpdateImportItemDto,
  ConfirmImportDto,
  ImportBatchSummary,
  ImportBatchDetail,
  ImportItemDetail,
} from '../dto/question-import.dto';

/**
 * 分页响应接口
 */
export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/**
 * 试题导入服务
 * 处理试题的批量导入、解析、确认入库等功能
 */
@Injectable()
export class QuestionImportService {
  constructor(
    @InjectRepository(QuestionImportBatch)
    private readonly batchRepo: Repository<QuestionImportBatch>,
    @InjectRepository(QuestionImportItem)
    private readonly itemRepo: Repository<QuestionImportItem>,
    @InjectRepository(Question)
    private readonly questionRepo: Repository<Question>,
    @InjectRepository(Subject)
    private readonly subjectRepo: Repository<Subject>,
    @InjectRepository(KnowledgePoint)
    private readonly knowledgePointRepo: Repository<KnowledgePoint>,
    private readonly fileStorageService: FileStorageService,
    private readonly dataSource: DataSource,
    private readonly aiAnalysisService: AiAnalysisService,
  ) {}

  // ==================== 批次管理 ====================

  /**
   * 创建文件上传批次
   */
  async createFileImportBatch(
    adminId: string,
    file: Express.Multer.File,
    name?: string,
    subjectId?: string,
  ): Promise<QuestionImportBatch> {
    // 保存文件
    const uploadedFile =
      await this.fileStorageService.saveQuestionImportFile(file);
    const fileCategory = this.fileStorageService.getFileCategory(file.mimetype);

    // 创建批次
    const batch = this.batchRepo.create({
      adminId,
      name: name || uploadedFile.originalName,
      subjectId: subjectId || null,
      sourceType:
        fileCategory === 'pdf' ? ImportSourceType.PDF : ImportSourceType.IMAGE,
      sourceFilePath: uploadedFile.filePath,
      sourceFileName: uploadedFile.originalName,
      status: ImportBatchStatus.PENDING,
    });

    return this.batchRepo.save(batch);
  }

  /**
   * 创建文本输入批次
   */
  async createTextImportBatch(
    adminId: string,
    dto: CreateTextImportDto,
  ): Promise<QuestionImportBatch> {
    const batch = this.batchRepo.create({
      adminId,
      name: dto.name,
      subjectId: dto.subjectId || null,
      sourceType: ImportSourceType.TEXT,
      rawContent: dto.rawContent,
      status: ImportBatchStatus.PENDING,
    });

    return this.batchRepo.save(batch);
  }

  /**
   * 获取批次列表
   */
  async findAllBatches(
    query: QueryImportBatchesDto,
  ): Promise<PaginatedResponse<ImportBatchSummary>> {
    const { page = 1, limit = 20, status, subjectId } = query;
    const skip = (page - 1) * limit;

    const queryBuilder = this.batchRepo
      .createQueryBuilder('batch')
      .leftJoin('batch.subject', 'subject')
      .select([
        'batch.id',
        'batch.name',
        'batch.sourceType',
        'batch.sourceFileName',
        'batch.status',
        'batch.totalQuestions',
        'batch.successCount',
        'batch.failedCount',
        'batch.subjectId',
        'batch.createdAt',
        'batch.updatedAt',
        'subject.name',
      ]);

    if (status) {
      queryBuilder.andWhere('batch.status = :status', { status });
    }

    if (subjectId) {
      queryBuilder.andWhere('batch.subjectId = :subjectId', { subjectId });
    }

    queryBuilder.orderBy('batch.createdAt', 'DESC').skip(skip).take(limit);

    const [batches, total] = await queryBuilder.getManyAndCount();

    const data: ImportBatchSummary[] = batches.map((batch) => ({
      id: batch.id,
      name: batch.name,
      sourceType: batch.sourceType,
      sourceFileName: batch.sourceFileName,
      status: batch.status,
      totalQuestions: batch.totalQuestions,
      successCount: batch.successCount,
      failedCount: batch.failedCount,
      subjectId: batch.subjectId,
      subjectName: batch.subject?.name || null,
      createdAt: batch.createdAt,
      updatedAt: batch.updatedAt,
    }));

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * 获取批次详情（包含导入项）
   */
  async findBatchById(id: string): Promise<ImportBatchDetail> {
    const batch = await this.batchRepo.findOne({
      where: { id },
      relations: ['subject', 'admin', 'items'],
    });

    if (!batch) {
      throw new NotFoundException('导入批次不存在');
    }

    // 按序号排序导入项
    const sortedItems = (batch.items || []).sort(
      (a, b) => a.sequence - b.sequence,
    );

    return {
      id: batch.id,
      name: batch.name,
      sourceType: batch.sourceType,
      sourceFileName: batch.sourceFileName,
      sourceFilePath: batch.sourceFilePath,
      rawContent: batch.rawContent,
      ocrResult: batch.ocrResult,
      parsedContent: batch.parsedContent,
      status: batch.status,
      totalQuestions: batch.totalQuestions,
      successCount: batch.successCount,
      failedCount: batch.failedCount,
      aiAnalyzedCount: batch.aiAnalyzedCount,
      errorMessage: batch.errorMessage,
      subjectId: batch.subjectId,
      subjectName: batch.subject?.name || null,
      adminId: batch.adminId,
      adminName: batch.admin?.username || '',
      confirmedAt: batch.confirmedAt,
      createdAt: batch.createdAt,
      updatedAt: batch.updatedAt,
      items: sortedItems.map((item) => this.toItemDetail(item)),
    };
  }

  /**
   * 更新批次信息
   */
  async updateBatch(
    id: string,
    dto: UpdateImportBatchDto,
  ): Promise<QuestionImportBatch> {
    const batch = await this.batchRepo.findOne({ where: { id } });
    if (!batch) {
      throw new NotFoundException('导入批次不存在');
    }

    if (batch.status === ImportBatchStatus.CONFIRMED) {
      throw new ConflictException('已确认的批次不能修改');
    }

    Object.assign(batch, dto);
    return this.batchRepo.save(batch);
  }

  /**
   * 删除批次
   */
  async deleteBatch(id: string): Promise<void> {
    const batch = await this.batchRepo.findOne({ where: { id } });
    if (!batch) {
      throw new NotFoundException('导入批次不存在');
    }

    if (batch.status === ImportBatchStatus.CONFIRMED) {
      throw new ConflictException('已确认的批次不能删除');
    }

    // 删除关联文件
    if (batch.sourceFilePath) {
      await this.fileStorageService.deleteFile(batch.sourceFilePath);
    }

    await this.batchRepo.remove(batch);
  }

  // ==================== 导入项管理 ====================

  /**
   * 获取单个导入项
   */
  async findItemById(id: string): Promise<QuestionImportItem> {
    const item = await this.itemRepo.findOne({
      where: { id },
      relations: ['batch'],
    });
    if (!item) {
      throw new NotFoundException('导入项不存在');
    }
    return item;
  }

  /**
   * 更新导入项（人工编辑）
   */
  async updateItem(
    id: string,
    dto: UpdateImportItemDto,
  ): Promise<QuestionImportItem> {
    const item = await this.findItemById(id);

    if (item.batch.status === ImportBatchStatus.CONFIRMED) {
      throw new ConflictException('已确认的批次中的项目不能修改');
    }

    Object.assign(item, dto);
    item.status = ImportItemStatus.EDITED;

    // 重新验证
    item.validationErrors = this.validateImportItem(item);
    item.isValid = item.validationErrors.length === 0;

    return this.itemRepo.save(item);
  }

  /**
   * 验证导入项
   */
  private validateImportItem(item: QuestionImportItem): string[] {
    const errors: string[] = [];

    if (!item.content?.trim()) {
      errors.push('题目内容不能为空');
    }

    if (!item.type) {
      errors.push('题目类型不能为空');
    }

    if (!item.answer || item.answer.length === 0) {
      errors.push('答案不能为空');
    }

    if (!item.options || Object.keys(item.options).length === 0) {
      errors.push('选项不能为空');
    }

    // 验证答案是否在选项中
    if (item.options && item.answer) {
      const optionKeys = Object.keys(item.options);
      for (const ans of item.answer) {
        if (!optionKeys.includes(ans)) {
          errors.push(`答案 "${ans}" 不在选项中`);
        }
      }
    }

    return errors;
  }

  /**
   * 跳过导入项
   */
  async skipItem(id: string): Promise<QuestionImportItem> {
    const item = await this.findItemById(id);
    item.status = ImportItemStatus.SKIPPED;
    return this.itemRepo.save(item);
  }

  /**
   * 批量更新导入项状态
   */
  async batchUpdateItemsStatus(
    batchId: string,
    itemIds: string[],
    status: ImportItemStatus,
  ): Promise<number> {
    const result = await this.itemRepo.update(
      { id: In(itemIds), batchId },
      { status },
    );
    return result.affected || 0;
  }

  // ==================== 解析相关（预留接口） ====================

  /**
   * 更新 OCR 识别结果
   * 由外部 OCR 服务调用
   */
  async updateOcrResult(
    batchId: string,
    ocrResult: string,
  ): Promise<QuestionImportBatch> {
    const batch = await this.batchRepo.findOne({ where: { id: batchId } });
    if (!batch) {
      throw new NotFoundException('导入批次不存在');
    }

    batch.ocrResult = ocrResult;
    batch.status = ImportBatchStatus.PARSING;
    return this.batchRepo.save(batch);
  }

  /**
   * 更新解析结果并创建导入项
   * 由外部 AI 解析服务调用
   */
  async updateParseResult(
    batchId: string,
    parsedContent: string,
    items: Array<{
      type?: string;
      content: string;
      options?: Record<string, string>;
      answer?: string[];
      explanation?: string;
      difficulty?: string;
      knowledgePointNames?: string[];
      rawText?: string;
    }>,
  ): Promise<QuestionImportBatch> {
    const batch = await this.batchRepo.findOne({ where: { id: batchId } });
    if (!batch) {
      throw new NotFoundException('导入批次不存在');
    }

    // 使用事务
    return this.dataSource.transaction(async (manager) => {
      // 删除旧的导入项
      await manager.delete(QuestionImportItem, { batchId });

      // 创建新的导入项
      const importItems: QuestionImportItem[] = [];
      for (let i = 0; i < items.length; i++) {
        const itemData = items[i];
        const importItem = manager.create(QuestionImportItem, {
          batchId,
          sequence: i + 1,
          type: itemData.type as QuestionImportItem['type'],
          content: itemData.content,
          options: itemData.options || null,
          answer: itemData.answer || null,
          explanation: itemData.explanation || null,
          difficulty: itemData.difficulty as QuestionImportItem['difficulty'],
          knowledgePointNames: itemData.knowledgePointNames || null,
          rawText: itemData.rawText || null,
          status: ImportItemStatus.PENDING,
        });

        // 验证
        importItem.validationErrors = this.validateImportItem(importItem);
        importItem.isValid = importItem.validationErrors.length === 0;

        importItems.push(importItem);
      }

      await manager.save(QuestionImportItem, importItems);

      // 更新批次状态
      batch.parsedContent = parsedContent;
      batch.status = ImportBatchStatus.PARSED;
      batch.totalQuestions = items.length;
      batch.failedCount = importItems.filter((item) => !item.isValid).length;

      return manager.save(QuestionImportBatch, batch);
    });
  }

  /**
   * 标记批次处理失败
   */
  async markBatchFailed(
    batchId: string,
    errorMessage: string,
  ): Promise<QuestionImportBatch> {
    const batch = await this.batchRepo.findOne({ where: { id: batchId } });
    if (!batch) {
      throw new NotFoundException('导入批次不存在');
    }

    batch.status = ImportBatchStatus.FAILED;
    batch.errorMessage = errorMessage;
    return this.batchRepo.save(batch);
  }

  /**
   * 更新批次状态
   */
  async updateBatchStatus(
    batchId: string,
    status: ImportBatchStatus,
  ): Promise<QuestionImportBatch> {
    const batch = await this.batchRepo.findOne({ where: { id: batchId } });
    if (!batch) {
      throw new NotFoundException('导入批次不存在');
    }

    batch.status = status;
    return this.batchRepo.save(batch);
  }

  // ==================== AI 分析相关方法 ====================

  /**
   * 获取待 AI 分析的导入项
   */
  async getPendingAiAnalysisItems(
    batchId: string,
  ): Promise<QuestionImportItem[]> {
    return this.itemRepo.find({
      where: {
        batchId,
        aiAnalysisStatus: 'pending' as never,
      },
      order: { sequence: 'ASC' },
    });
  }

  /**
   * 更新导入项的 AI 分析状态
   */
  async updateItemAiStatus(
    itemId: string,
    status: 'pending' | 'analyzing' | 'completed' | 'failed',
    error?: string,
  ): Promise<void> {
    await this.itemRepo.update(itemId, {
      aiAnalysisStatus: status as never,
      aiAnalysisError: error || null,
    });
  }

  /**
   * 更新导入项的 AI 分析结果
   */
  async updateItemWithAiAnalysis(
    itemId: string,
    data: {
      type?: string;
      answer?: string[];
      explanation?: string;
      knowledgePointNames?: string[];
      aiAnalysisStatus: 'completed' | 'failed';
    },
  ): Promise<void> {
    const updateData: Partial<QuestionImportItem> = {
      aiAnalysisStatus: data.aiAnalysisStatus as never,
    };

    if (data.type) {
      updateData.type = data.type as never;
    }
    if (data.answer) {
      updateData.answer = data.answer;
    }
    if (data.explanation) {
      updateData.explanation = data.explanation;
    }
    if (data.knowledgePointNames) {
      updateData.knowledgePointNames = data.knowledgePointNames;
    }

    await this.itemRepo.update(itemId, updateData);
  }

  /**
   * 增加批次的 AI 分析完成计数
   */
  async incrementAiAnalyzedCount(batchId: string): Promise<void> {
    await this.batchRepo.increment({ id: batchId }, 'aiAnalyzedCount', 1);
  }

  // ==================== 确认入库 ====================

  /**
   * 确认入库
   * 支持两种模式：
   * 1. 手动模式：指定 subjectId，所有题目归入同一科目
   * 2. 自动分类模式：autoClassify=true，根据题目内容自动识别科目和知识点
   */
  async confirmImport(
    batchId: string,
    dto: ConfirmImportDto,
  ): Promise<{
    successCount: number;
    failedCount: number;
    errors: Array<{ sequence: number; error: string }>;
  }> {
    const batch = await this.batchRepo.findOne({
      where: { id: batchId },
      relations: ['items'],
    });

    if (!batch) {
      throw new NotFoundException('导入批次不存在');
    }

    if (batch.status === ImportBatchStatus.CONFIRMED) {
      throw new ConflictException('该批次已确认入库');
    }

    if (
      batch.status !== ImportBatchStatus.PARSED &&
      batch.status !== ImportBatchStatus.AI_ANALYZING
    ) {
      throw new BadRequestException('批次尚未完成解析，无法入库');
    }

    // 获取要入库的项目
    let itemsToImport = batch.items.filter(
      (item) => item.isValid && item.status !== ImportItemStatus.SKIPPED,
    );

    if (dto.itemIds && dto.itemIds.length > 0) {
      itemsToImport = itemsToImport.filter((item) =>
        dto.itemIds!.includes(item.id),
      );
    }

    // 如果是自动分类模式，先进行分类
    const classificationMap: Map<string, SubjectClassification> = new Map();
    if (dto.autoClassify) {
      const classifications = await this.aiAnalysisService.classifyQuestions(
        itemsToImport.map((item) => ({
          content: item.content,
          options: item.options || {},
        })),
      );
      itemsToImport.forEach((item, index) => {
        classificationMap.set(item.id, classifications[index]);
      });
    } else if (dto.subjectId) {
      // 手动模式，验证科目存在
      const subject = await this.subjectRepo.findOne({
        where: { id: dto.subjectId },
      });
      if (!subject) {
        throw new NotFoundException('科目不存在');
      }
    } else {
      throw new BadRequestException('必须选择科目或启用自动分类');
    }

    const errors: Array<{ sequence: number; error: string }> = [];
    let successCount = 0;
    const subjectCountMap: Map<string, number> = new Map();

    // 使用事务入库
    await this.dataSource.transaction(async (manager) => {
      for (const item of itemsToImport) {
        try {
          let subjectId = dto.subjectId;
          let knowledgePointIds: string[] = [];

          // 自动分类模式：获取或创建科目和知识点
          if (dto.autoClassify) {
            const classification = classificationMap.get(item.id);
            if (classification) {
              // 获取或创建科目
              subjectId = await this.getOrCreateSubject(
                manager,
                classification.subject,
              );

              // 获取或创建知识点
              if (classification.knowledgePointPath.length > 0) {
                const knowledgePointId =
                  await this.getOrCreateKnowledgePointPath(
                    manager,
                    subjectId,
                    classification.knowledgePointPath,
                  );
                if (knowledgePointId) {
                  knowledgePointIds = [knowledgePointId];
                }
              }
            }
          }

          if (!subjectId) {
            throw new Error('无法确定科目');
          }

          // 创建正式题目
          const question = manager.create(Question, {
            subjectId,
            type: item.type!,
            content: item.content,
            options: item.options!,
            answer: item.answer!,
            explanation: item.explanation,
            difficulty: item.difficulty || QuestionDifficulty.MEDIUM,
          });

          const savedQuestion = await manager.save(Question, question);

          // 更新导入项状态和知识点
          item.status = ImportItemStatus.CONFIRMED;
          item.questionId = savedQuestion.id;
          if (knowledgePointIds.length > 0) {
            item.knowledgePointIds = knowledgePointIds;
          }
          await manager.save(QuestionImportItem, item);

          // 统计各科目入库数量
          subjectCountMap.set(
            subjectId,
            (subjectCountMap.get(subjectId) || 0) + 1,
          );
          successCount++;
        } catch (error) {
          errors.push({
            sequence: item.sequence,
            error: error instanceof Error ? error.message : '入库失败',
          });
          item.status = ImportItemStatus.FAILED;
          await manager.save(QuestionImportItem, item);
        }
      }

      // 更新各科目题目数量
      for (const [subjectId, count] of subjectCountMap) {
        await manager.increment(
          Subject,
          { id: subjectId },
          'questionCount',
          count,
        );
      }

      // 更新批次状态
      batch.status = ImportBatchStatus.CONFIRMED;
      batch.subjectId = dto.autoClassify ? null : dto.subjectId || null;
      batch.successCount = successCount;
      batch.failedCount = errors.length;
      batch.confirmedAt = new Date();
      await manager.save(QuestionImportBatch, batch);
    });

    return {
      successCount,
      failedCount: errors.length,
      errors,
    };
  }

  /**
   * 获取或创建科目
   */
  private async getOrCreateSubject(
    manager: EntityManager,
    subjectName: string,
  ): Promise<string> {
    // 先查找现有科目
    let subject = await manager.findOne(Subject, {
      where: { name: subjectName },
    });

    if (!subject) {
      // 创建新科目
      subject = manager.create(Subject, {
        name: subjectName,
        description: `自动创建的科目: ${subjectName}`,
        questionCount: 0,
        isActive: true,
      });
      subject = await manager.save(Subject, subject);
    }

    return subject.id;
  }

  /**
   * 获取或创建知识点路径
   * @param manager 事务管理器
   * @param subjectId 科目ID
   * @param path 知识点路径 ['生理学', '循环系统', '心脏']
   * @returns 最深层知识点的ID
   */
  private async getOrCreateKnowledgePointPath(
    manager: EntityManager,
    subjectId: string,
    path: string[],
  ): Promise<string | null> {
    if (path.length === 0) return null;

    let parentId: string | null = null;
    let lastKnowledgePointId: string | null = null;

    for (let level = 0; level < path.length; level++) {
      const name = path[level];

      // 查找现有知识点
      let knowledgePoint = await manager.findOne(KnowledgePoint, {
        where: {
          subjectId,
          name,
          parentId: parentId || undefined,
        },
      });

      if (!knowledgePoint) {
        // 创建新知识点
        knowledgePoint = manager.create(KnowledgePoint, {
          subjectId,
          parentId,
          name,
          level: level + 1,
          path: path.slice(0, level + 1).join('/'),
          questionCount: 0,
          isActive: true,
        });
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        knowledgePoint = await manager.save(knowledgePoint);
      }
      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-assignment
      parentId = knowledgePoint.id;
      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-assignment
      lastKnowledgePointId = knowledgePoint.id;
    }

    // 增加知识点题目计数
    if (lastKnowledgePointId) {
      await manager.increment(
        KnowledgePoint,
        { id: lastKnowledgePointId },
        'questionCount',
        1,
      );
    }

    return lastKnowledgePointId;
  }

  // ==================== 辅助方法 ====================

  /**
   * 转换为导入项详情
   */
  private toItemDetail(item: QuestionImportItem): ImportItemDetail {
    return {
      id: item.id,
      sequence: item.sequence,
      type: item.type,
      content: item.content,
      options: item.options,
      answer: item.answer,
      explanation: item.explanation,
      difficulty: item.difficulty,
      knowledgePointIds: item.knowledgePointIds,
      knowledgePointNames: item.knowledgePointNames,
      rawText: item.rawText,
      status: item.status,
      isValid: item.isValid,
      validationErrors: item.validationErrors,
      questionId: item.questionId,
      aiAnalysisStatus: item.aiAnalysisStatus as
        | 'pending'
        | 'analyzing'
        | 'completed'
        | 'failed',
      aiAnalysisError: item.aiAnalysisError,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    };
  }

  /**
   * 获取批次原始文件内容（用于 OCR 处理）
   */
  async getBatchFileContent(batchId: string): Promise<{
    type: ImportSourceType;
    content: string; // Base64 编码的文件内容或原始文本
    fileName: string | null;
  }> {
    const batch = await this.batchRepo.findOne({ where: { id: batchId } });
    if (!batch) {
      throw new NotFoundException('导入批次不存在');
    }

    if (batch.sourceType === ImportSourceType.TEXT) {
      return {
        type: batch.sourceType,
        content: batch.rawContent || '',
        fileName: null,
      };
    }

    if (!batch.sourceFilePath) {
      throw new BadRequestException('批次文件不存在');
    }

    const base64Content = await this.fileStorageService.readFileAsBase64(
      batch.sourceFilePath,
    );
    return {
      type: batch.sourceType,
      content: base64Content,
      fileName: batch.sourceFileName,
    };
  }
}
