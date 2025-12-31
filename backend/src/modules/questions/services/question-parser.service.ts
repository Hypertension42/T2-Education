import { Injectable, Logger, Inject, forwardRef } from '@nestjs/common';
import { QuestionImportService } from './question-import.service';
import {
  AiAnalysisService,
  AnswerSource,
  QuestionCompleteness,
} from './ai-analysis.service';
import { QuestionType, QuestionDifficulty } from '../entities/question.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { KnowledgePoint } from '../entities/knowledge-point.entity';

/**
 * 解析后的单个题目
 */
export interface ParsedQuestion {
  type: QuestionType;
  content: string;
  options: Record<string, string>;
  answer: string[];
  explanation?: string;
  difficulty?: QuestionDifficulty;
  knowledgePointNames?: string[];
  /** AI 推荐的题目类型 */
  suggestedType?: string;
  /** 类型判断置信度 */
  typeConfidence?: number;
  /** 答案来源 */
  answerSource?: AnswerSource;
  /** 答案置信度 */
  answerConfidence?: number;
  /** 题目完整性状态 */
  completeness?: QuestionCompleteness;
  /** 完整性问题列表 */
  completenessIssues?: string[];
  /** LLM 生成的答案解析 */
  llmExplanation?: string;
  rawText?: string;
}

/**
 * 解析结果
 */
export interface ParseResult {
  success: boolean;
  questions: ParsedQuestion[];
  /** 完整的题目 */
  completeQuestions: ParsedQuestion[];
  /** 残缺的题目（需要人工处理） */
  incompleteQuestions: ParsedQuestion[];
  parsedContent: string;
  errorMessage?: string;
}

/**
 * 试题解析服务
 * 负责将 OCR 识别的文本解析为结构化的试题数据
 * 集成 AI 分析进行知识点匹配和题目类型推荐
 */
@Injectable()
export class QuestionParserService {
  private readonly logger = new Logger(QuestionParserService.name);

  constructor(
    private readonly importService: QuestionImportService,
    @Inject(forwardRef(() => AiAnalysisService))
    private readonly aiAnalysisService: AiAnalysisService,
    @InjectRepository(KnowledgePoint)
    private readonly knowledgePointRepo: Repository<KnowledgePoint>,
  ) {}

  /**
   * 解析文本为结构化试题
   * @param text OCR 识别的原始文本
   * @returns 解析结果
   */
  parseText(text: string): ParseResult {
    this.logger.log(`开始解析文本，长度: ${text.length} 字符`);
    // 打印前500个字符用于调试
    this.logger.log(`文本内容预览:\n${text.substring(0, 500)}`);

    // 使用规则解析
    const rulesResult = this.parseWithRules(text);

    if (rulesResult.success && rulesResult.questions.length > 0) {
      this.logger.log(
        `规则解析成功，识别到 ${rulesResult.questions.length} 道题目`,
      );
      return rulesResult;
    }

    // 规则解析失败，记录完整文本便于调试
    this.logger.warn('规则解析未能识别到有效题目');
    this.logger.warn(`完整文本内容:\n${text}`);
    return {
      success: false,
      questions: [],
      completeQuestions: [],
      incompleteQuestions: [],
      parsedContent: text,
      errorMessage:
        '无法识别试题格式，请确保文本包含标准格式的选择题（题号、选项、答案）',
    };
  }

  /**
   * 处理导入批次的解析（快速阶段）
   * 只进行规则解析，不进行AI分析，立即返回结果
   * @param batchId 批次 ID
   */
  async processBatch(batchId: string): Promise<void> {
    try {
      // 更新状态为解析中
      await this.importService.updateBatchStatus(batchId, 'parsing' as never);
      this.logger.log(`开始规则解析，批次: ${batchId}`);

      // 获取批次详情
      const batch = await this.importService.findBatchById(batchId);

      // 获取要解析的文本（OCR 结果或原始文本）
      const textToparse = batch.ocrResult || batch.rawContent;
      if (!textToparse) {
        throw new Error('没有可解析的文本内容');
      }

      // 规则解析（快速，不调用AI）
      const parseResult = this.parseText(textToparse);

      if (parseResult.success) {
        // 保存解析结果（不包含AI分析）
        await this.importService.updateParseResult(
          batchId,
          parseResult.parsedContent,
          parseResult.questions.map((q) => ({
            type: q.type,
            content: q.content,
            options: q.options,
            answer: q.answer,
            explanation: q.explanation,
            difficulty: q.difficulty,
            knowledgePointNames: q.knowledgePointNames,
            rawText: q.rawText,
          })),
        );
        this.logger.log(
          `规则解析完成，批次: ${batchId}，识别 ${parseResult.questions.length} 道题目`,
        );

        // 启动后台AI分析（非阻塞）
        this.startBackgroundAiAnalysis(batchId).catch((err) => {
          this.logger.error(`后台AI分析启动失败: ${err}`);
        });
      } else {
        await this.importService.markBatchFailed(
          batchId,
          parseResult.errorMessage || '解析失败',
        );
      }
    } catch (error) {
      this.logger.error(`解析失败，批次 ${batchId}:`, error);
      await this.importService.markBatchFailed(
        batchId,
        error instanceof Error ? error.message : '解析处理异常',
      );
    }
  }

  /**
   * 后台异步AI分析
   * 逐个分析每道题目，实时更新进度
   */
  async startBackgroundAiAnalysis(batchId: string): Promise<void> {
    this.logger.log(`开始后台AI分析，批次: ${batchId}`);

    try {
      // 更新批次状态为AI分析中
      await this.importService.updateBatchStatus(
        batchId,
        'ai_analyzing' as never,
      );

      // 获取所有待分析的导入项
      const items = await this.importService.getPendingAiAnalysisItems(batchId);
      this.logger.log(`待AI分析的题目数量: ${items.length}`);

      // 获取知识点列表
      const knowledgePoints = await this.knowledgePointRepo.find({
        select: ['name'],
      });
      const knowledgePointNames = knowledgePoints.map((kp) => kp.name);

      // 逐个分析每道题目
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        this.logger.log(
          `分析题目 ${i + 1}/${items.length}: ${item.content.substring(0, 30)}...`,
        );

        try {
          // 标记为分析中
          await this.importService.updateItemAiStatus(item.id, 'analyzing');

          // 进行AI分析
          const analysisResult = await this.aiAnalysisService.analyzeQuestion(
            item.content,
            item.options || {},
            item.answer || [],
            knowledgePointNames,
          );

          // 更新题目信息
          await this.importService.updateItemWithAiAnalysis(item.id, {
            type: analysisResult.dbType,
            answer:
              item.answer && item.answer.length > 0
                ? item.answer
                : analysisResult.extractedAnswer || [],
            explanation: item.explanation || analysisResult.llmExplanation,
            knowledgePointNames:
              analysisResult.knowledgePoints.length > 0
                ? analysisResult.knowledgePoints
                    .slice(0, 3)
                    .map((kp) => kp.name)
                : item.knowledgePointNames || undefined,
            aiAnalysisStatus: 'completed',
          });

          // 更新批次的分析进度
          await this.importService.incrementAiAnalyzedCount(batchId);

          this.logger.log(`题目 ${i + 1} 分析完成`);
        } catch (error) {
          this.logger.error(`题目 ${item.id} 分析失败:`, error);
          await this.importService.updateItemAiStatus(
            item.id,
            'failed',
            error instanceof Error ? error.message : '分析失败',
          );
        }
      }

      // 所有题目分析完成，更新批次状态为已解析
      await this.importService.updateBatchStatus(batchId, 'parsed' as never);
      this.logger.log(`批次 ${batchId} AI分析全部完成`);
    } catch (error) {
      this.logger.error(`后台AI分析失败，批次 ${batchId}:`, error);
      // AI分析失败不影响整体流程，批次仍然可用
      await this.importService.updateBatchStatus(batchId, 'parsed' as never);
    }
  }

  /**
   * 使用 AI 分析增强解析结果
   * - 智能提取答案
   * - 匹配知识点
   * - 推荐题目类型
   * - 检测题目完整性
   */
  private async enrichQuestionsWithAi(
    questions: ParsedQuestion[],
  ): Promise<ParsedQuestion[]> {
    this.logger.log(`开始 AI 增强分析，共 ${questions.length} 道题目`);

    try {
      // 获取所有知识点（无论是否配置了 API Key 都需要）
      const knowledgePoints = await this.knowledgePointRepo.find({
        select: ['name'],
      });
      const knowledgePointNames = knowledgePoints.map((kp) => kp.name);

      this.logger.log(`数据库知识点数量: ${knowledgePointNames.length}`);
      this.logger.log(
        `SiliconFlow API 配置状态: ${this.aiAnalysisService.isConfigured() ? '已配置' : '未配置'}`,
      );

      // 批量分析（即使没有配置 API Key，也会进行答案提取和完整性检测）
      const analysisResults = await this.aiAnalysisService.analyzeQuestions(
        questions.map((q) => ({
          content: q.content,
          options: q.options,
          answer: q.answer,
        })),
        knowledgePointNames,
      );

      // 合并分析结果
      return questions.map((q, index) => {
        const analysis = analysisResults[index];
        if (analysis) {
          // 如果没有答案，使用 AI 提取的答案
          const finalAnswer =
            q.answer.length > 0 ? q.answer : analysis.extractedAnswer || [];

          const enriched: ParsedQuestion = {
            ...q,
            // 使用最终答案
            answer: finalAnswer,
            answerSource: q.answer.length > 0 ? 'ocr' : analysis.answerSource,
            answerConfidence:
              q.answer.length > 0 ? 1.0 : analysis.answerConfidence,
            // 使用 AI 推荐的知识点（取前3个）
            knowledgePointNames:
              analysis.knowledgePoints.length > 0
                ? analysis.knowledgePoints.slice(0, 3).map((kp) => kp.name)
                : q.knowledgePointNames,
            // 使用 AI 推荐的题目类型（如果置信度高）
            type: analysis.typeConfidence > 0.8 ? analysis.dbType : q.type,
            suggestedType: analysis.suggestedType,
            typeConfidence: analysis.typeConfidence,
            // 完整性信息
            completeness: analysis.completeness,
            completenessIssues: analysis.completenessIssues,
            // LLM 生成的解析（如果有且原题没有解析）
            explanation: q.explanation || analysis.llmExplanation,
            llmExplanation: analysis.llmExplanation,
          };

          // 日志记录分析结果
          if (analysis.extractedAnswer && analysis.extractedAnswer.length > 0) {
            this.logger.log(
              `题目 "${q.content.substring(0, 30)}..." 智能提取答案: ${analysis.extractedAnswer.join(', ')} (来源: ${analysis.answerSource}, 置信度: ${analysis.answerConfidence})`,
            );
          }

          return enriched;
        }
        return q;
      });
    } catch (error) {
      this.logger.error('AI 分析失败，返回原始结果:', error);
      return questions;
    }
  }

  /**
   * 预处理 OCR 文本
   * - 将同行的选项拆分为多行
   * - 处理 LaTeX 公式
   * - 识别题目末尾的嵌入答案格式
   */
  /* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-argument */
  private preprocessOcrText(text: string): string {
    let processed = text;

    // 1. 处理 LaTeX 公式，转换为可读文本
    processed = processed.replace(/\\\(([^)]+)\\\)/g, (_, latex) =>
      this.latexToText(latex),
    );
    processed = processed.replace(/\$([^$]+)\$/g, (_, latex) =>
      this.latexToText(latex),
    );
    processed = processed.replace(/\\\[([^\]]+)\\\]/g, (_, latex) =>
      this.latexToText(latex),
    );
    processed = processed.replace(/\$\$([^$]+)\$\$/g, (_, latex) =>
      this.latexToText(latex),
    );

    // 2. 处理题目末尾嵌入答案的格式
    // 识别模式："...指B\nA.大动脉" 或 "...是 ABC\nA.肝脏" 表示答案是B或ABC，A是第一个选项
    // 支持单选和多选答案格式：B, AB, ABC, ABCD, A、B, A、B、C 等
    processed = processed.replace(
      /([\u4e00-\u9fa5])\s*([A-E][、,，A-E]*)\s*\n\s*([A-E])[.、．]/gi,
      (match, ending, answer, firstOption) => {
        // 标准化答案格式：去除分隔符，只保留字母
        const cleanAnswer = answer.toUpperCase().replace(/[、,，]/g, '');
        return `${ending}[ANS:${cleanAnswer}]\n${firstOption}.`;
      },
    );

    // 2.1 处理同行的嵌入答案格式： "...指ABC A.大动脉" 或 "...是 B A.肝脏"
    processed = processed.replace(
      /([\u4e00-\u9fa5])\s*([A-E][、,，A-E]*)\s+([A-E])[.、．]/gi,
      (match, ending, answer, firstOption) => {
        const cleanAnswer = answer.toUpperCase().replace(/[、,，]/g, '');
        return `${ending}[ANS:${cleanAnswer}]\n${firstOption}.`;
      },
    );

    // 3. 将同行的多个选项拆分为多行
    // 匹配 "选项内容 B.下一个选项" 的模式
    processed = processed.replace(
      /([^\n])\s{2,}([A-E])[.、．]\s*/gi,
      '$1\n$2. ',
    );

    // 4. 确保选项字母后有标点(针对行首的选项)
    processed = processed.replace(/^([A-E])([^.、．\s[\]])/gim, '$1. $2');

    this.logger.log(`预处理后文本预览:\n${processed.substring(0, 800)}`);
    return processed;
  }
  /* eslint-enable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-argument */

  /**
   * 将 LaTeX 公式转换为可读文本
   */
  private latexToText(latex: string): string {
    let text = latex;

    // 处理分数 \frac{a}{b} 或 {a}/{b}
    text = text.replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '$1/$2');
    text = text.replace(/\{([^}]+)\}\/\{([^}]+)\}/g, '$1/$2');

    // 处理 \left( 和 \right)
    text = text.replace(/\\left\(/g, '(');
    text = text.replace(/\\right\)/g, ')');
    text = text.replace(/\\left\[/g, '[');
    text = text.replace(/\\right\]/g, ']');

    // 处理 \mathrm{} 等文本命令
    text = text.replace(/\\mathrm\{([^}]+)\}/g, '$1');
    text = text.replace(/\\text\{([^}]+)\}/g, '$1');
    text = text.replace(/\\textbf\{([^}]+)\}/g, '$1');

    // 处理上下标
    text = text.replace(/\^\{([^}]+)\}/g, '^$1');
    text = text.replace(/_\{([^}]+)\}/g, '_$1');
    text = text.replace(/\^([0-9])/g, '^$1');
    text = text.replace(/_([0-9])/g, '_$1');

    // 处理希腊字母
    text = text.replace(/\\alpha/g, 'α');
    text = text.replace(/\\beta/g, 'β');
    text = text.replace(/\\gamma/g, 'γ');
    text = text.replace(/\\delta/g, 'δ');
    text = text.replace(/\\mu/g, 'μ');

    // 处理常见符号
    text = text.replace(/\\times/g, '×');
    text = text.replace(/\\div/g, '÷');
    text = text.replace(/\\pm/g, '±');
    text = text.replace(/\\leq/g, '≤');
    text = text.replace(/\\geq/g, '≥');
    text = text.replace(/\\neq/g, '≠');
    text = text.replace(/\\approx/g, '≈');

    // 移除剩余的反斜杠命令
    text = text.replace(/\\[a-zA-Z]+/g, '');

    // 清理多余的大括号
    text = text.replace(/\{([^{}]+)\}/g, '$1');

    // 清理多余空格
    text = text.replace(/\s+/g, ' ').trim();

    return text;
  }

  /**
   * 规则解析（适用于多种格式的试题）
   * 支持的格式：
   * - 题号. 题目内容 + 选项 + 答案
   * - 纯选项组（自动识别为一道题）
   * - 答案可选
   */
  private parseWithRules(text: string): ParseResult {
    // 预处理 OCR 文本
    const processedText = this.preprocessOcrText(text);
    const questions: ParsedQuestion[] = [];

    // 方法1: 尝试按题号分割
    const questionBlocks = this.splitByQuestionNumber(processedText);

    for (const block of questionBlocks) {
      const question = this.parseQuestionBlock(block);
      if (question) {
        questions.push(question);
      }
    }

    // 方法2: 如果方法1没有结果，尝试按选项组分割
    if (questions.length === 0) {
      this.logger.log('尝试按选项组分割...');
      const optionGroups = this.splitByOptionGroups(processedText);
      for (const group of optionGroups) {
        const question = this.parseOptionGroup(group);
        if (question) {
          questions.push(question);
        }
      }
    }

    // 根据完整性分类
    const completeQuestions = questions.filter(
      (q) =>
        q.completeness === 'complete' || q.completeness === 'missing_answer',
    );
    const incompleteQuestions = questions.filter(
      (q) =>
        q.completeness &&
        !['complete', 'missing_answer'].includes(q.completeness),
    );

    return {
      success: questions.length > 0,
      questions,
      completeQuestions,
      incompleteQuestions,
      parsedContent: text,
    };
  }

  /**
   * 按题号分割文本
   */
  private splitByQuestionNumber(text: string): string[] {
    const blocks = text.split(
      /(?=\n\s*\d+[.、．]|\n\s*[一二三四五六七八九十]+[、．])/,
    );
    return blocks.map((b) => b.trim()).filter((b) => b.length > 0);
  }

  /**
   * 按选项组分割（识别连续的 A, B, C, D, E 选项）
   */
  private splitByOptionGroups(
    text: string,
  ): { content: string; options: string }[] {
    const groups: { content: string; options: string }[] = [];
    const lines = text.split('\n');

    let currentContent = '';
    let currentOptions: string[] = [];

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;

      // 检查是否是选项行（A. B. C. D. E. 等）
      const optionMatch = trimmed.match(/^([A-Ea-e])[.、．\s]\s*(.+)$/);

      if (optionMatch) {
        const letter = optionMatch[1].toUpperCase();
        // 如果是新的选项组开始（A），保存之前的组
        if (letter === 'A' && currentOptions.length > 0) {
          groups.push({
            content: currentContent,
            options: currentOptions.join('\n'),
          });
          currentContent = '';
          currentOptions = [];
        }
        currentOptions.push(trimmed);
        // lastOptionLetter is tracked but not used in the current logic
      } else {
        // 非选项行
        // 如果还没有选项，这可能是题目内容
        if (currentOptions.length === 0) {
          currentContent += (currentContent ? '\n' : '') + trimmed;
        } else {
          // 已有选项后的非选项行可能是答案或下一题的开始
          // 检查是否是答案行
          if (trimmed.match(/^答案[：:]/)) {
            currentOptions.push(trimmed);
          } else if (trimmed.match(/^解析[：:]/)) {
            currentOptions.push(trimmed);
          } else {
            // 保存当前组，开始新组
            if (currentOptions.length >= 2) {
              groups.push({
                content: currentContent,
                options: currentOptions.join('\n'),
              });
            }
            currentContent = trimmed;
            currentOptions = [];
          }
        }
      }
    }

    // 保存最后一组
    if (currentOptions.length >= 2) {
      groups.push({
        content: currentContent,
        options: currentOptions.join('\n'),
      });
    }

    return groups;
  }

  /**
   * 解析选项组为题目
   */
  private parseOptionGroup(group: {
    content: string;
    options: string;
  }): ParsedQuestion | null {
    const { content, options: optionsText } = group;

    // 提取选项
    const options: Record<string, string> = {};
    const optionMatches = optionsText.matchAll(
      /([A-Ea-e])[.、．\s]\s*(.+?)(?=\n[A-Ea-e][.、．\s]|\n答案|\n解析|$)/gs,
    );
    for (const match of optionMatches) {
      options[match[1].toUpperCase()] = match[2].trim();
    }

    // 至少需要2个选项
    if (Object.keys(options).length < 2) {
      return null;
    }

    // 提取答案（可选）
    const answerMatch = optionsText.match(/答案[：:]\s*([A-Ea-e,，\s]+)/i);
    const answer = answerMatch
      ? answerMatch[1]
          .toUpperCase()
          .split(/[,，\s]+/)
          .filter(Boolean)
      : [];

    // 提取解析（可选）
    const explanationMatch = optionsText.match(/解析[：:]\s*(.+?)$/s);
    const explanation = explanationMatch
      ? explanationMatch[1].trim()
      : undefined;

    // 如果没有题目内容，使用占位符
    const questionContent = content || '（题目内容待补充）';

    return {
      type:
        answer.length > 1
          ? QuestionType.MULTIPLE_CHOICE
          : QuestionType.SINGLE_CHOICE,
      content: questionContent,
      options,
      answer,
      explanation,
      rawText: `${content}\n${optionsText}`,
    };
  }

  /**
   * 解析单个题目块（标准格式）
   *
   * 支持的格式：
   * 1. 标准格式：题目内容\n答案：X\nA.选项...
   * 2. 嵌入答案格式：题目内容[是/为/于/的]X\nA.选项...
   */
  private parseQuestionBlock(block: string): ParsedQuestion | null {
    this.logger.debug(`解析题目块:\n${block.substring(0, 200)}...`);

    // 1. 检查是否有预处理标记的嵌入答案 [ANS:X] 或 [ANS:ABC]
    let embeddedAnswer: string[] = [];
    const answerTagMatch = block.match(/\[ANS:([A-E]+)\]/);
    if (answerTagMatch) {
      // 将答案字符串拆分为数组，如 "ABC" -> ["A", "B", "C"]
      embeddedAnswer = answerTagMatch[1].split('');
      // 从 block 中移除标记
      block = block.replace(/\[ANS:[A-E]+\]/g, '');
      this.logger.log(`检测到嵌入答案标记: ${embeddedAnswer.join(', ')}`);
    }

    // 2. 提取题目内容（去掉题号，到第一个选项行之前）
    // 注意：选项必须是 "字母." 或 "字母、" 的格式，不能只是换行后的字母
    const contentMatch = block.match(
      /^\s*[\d一二三四五六七八九十]+[.、．]\s*(.+?)(?=\n\s*[A-E][.、．])/s,
    );

    let content = '';
    if (contentMatch) {
      content = contentMatch[1].trim();
    } else {
      // 尝试另一种匹配：没有明确选项分隔
      const altMatch = block.match(
        /^\s*[\d一二三四五六七八九十]+[.、．]\s*(.+?)$/s,
      );
      content = altMatch ? altMatch[1].trim() : '';
    }

    // 3. 检查并移除题目末尾的嵌入答案
    // 模式：任意中文字符 + (可选空格) + 答案字母(单个或多个)
    // 支持 "...指B" "...起ABC" "...是 BCD" "...指A、B、C" 等格式
    const endingAnswerMatch = content.match(
      /([\u4e00-\u9fa5])\s*([A-E][、,，A-E]*)$/i,
    );
    if (endingAnswerMatch) {
      // 标准化答案：去除分隔符，拆分为数组
      const answerStr = endingAnswerMatch[2]
        .toUpperCase()
        .replace(/[、,，]/g, '');
      const answerLetters = answerStr.split('');
      // 如果还没有检测到答案，记录这个答案
      if (embeddedAnswer.length === 0) {
        embeddedAnswer = answerLetters;
        this.logger.log(
          `从题目末尾检测到嵌入答案: ${answerLetters.join(', ')}`,
        );
      }
      // 从题目内容中移除答案字母和可能的空格，只保留中文结尾词
      content = content.replace(/([\u4e00-\u9fa5])\s*[A-E][、,，A-E]*$/i, '$1');
      this.logger.log(
        `已从题目中移除答案字母，题目结尾: "${content.slice(-10)}"`,
      );
    }

    // 4. 提取选项（只匹配明确的选项格式：字母 + 标点）
    const options: Record<string, string> = {};
    // 使用更精确的正则：选项必须在行首或有明确分隔
    const optionRegex =
      /(?:^|\n)\s*([A-E])[.、．]\s*([^\n]+?)(?=\n\s*[A-E][.、．]|\n\s*答案|\n\s*解析|$)/gs;
    const optionMatches = block.matchAll(optionRegex);

    for (const match of optionMatches) {
      const key = match[1].toUpperCase();
      let value = match[2].trim();

      // 清理选项值中可能残留的答案标记
      value = value.replace(/\[ANS:[A-E]\]/g, '').trim();

      if (value && value.length > 0) {
        options[key] = value;
        this.logger.debug(`识别选项 ${key}: ${value.substring(0, 30)}...`);
      }
    }

    // 5. 验证选项完整性（不自动填充，只记录警告）
    const optionKeys = Object.keys(options).sort();
    if (optionKeys.length >= 2) {
      const expectedFirst = 'A';
      if (!options[expectedFirst]) {
        this.logger.warn(`选项 A 缺失，现有选项: ${optionKeys.join(', ')}`);
      }
    }

    // 至少需要2个选项
    if (Object.keys(options).length < 2) {
      this.logger.warn(`选项数量不足: ${Object.keys(options).length}`);
      return null;
    }

    // 6. 提取答案
    const answerMatch = block.match(/答案[：:]\s*([A-E,，\s]+)/i);
    let answer = answerMatch
      ? answerMatch[1]
          .toUpperCase()
          .split(/[,，\s]+/)
          .filter(Boolean)
      : [];

    // 使用嵌入答案
    if (answer.length === 0 && embeddedAnswer.length > 0) {
      answer = embeddedAnswer;
    }

    // 7. 提取解析
    const explanationMatch = block.match(/解析[：:]\s*(.+?)$/s);
    const explanation = explanationMatch
      ? explanationMatch[1].trim()
      : undefined;

    // 8. 构建结果
    const questionContent = content || '（题目内容待补充）';

    return {
      type:
        answer.length > 1
          ? QuestionType.MULTIPLE_CHOICE
          : QuestionType.SINGLE_CHOICE,
      content: questionContent,
      options,
      answer,
      explanation,
      rawText: block,
    };
  }
}
