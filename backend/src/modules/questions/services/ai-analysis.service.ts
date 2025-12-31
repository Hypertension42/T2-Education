import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { QuestionType } from '../entities/question.entity';

/**
 * SiliconFlow Rerank API 响应
 */
interface RerankResult {
  document: { text: string };
  index: number;
  relevance_score: number;
}

interface RerankResponse {
  id: string;
  results: RerankResult[];
  tokens: {
    input_tokens: number;
    output_tokens: number;
  };
}

/**
 * 建议的题目类型（扩展类型，包含数据库中未定义的类型）
 */
export type SuggestedQuestionType =
  | 'single_choice' // 单选题
  | 'multiple_choice' // 多选题
  | 'true_false' // 判断题
  | 'fill_blank' // 填空题
  | 'short_answer'; // 简答题

/**
 * 题目完整性状态
 */
export type QuestionCompleteness =
  | 'complete' // 完整
  | 'missing_content' // 缺少题目内容
  | 'missing_options' // 选项不完整
  | 'missing_answer' // 缺少答案（可接受）
  | 'incomplete'; // 严重残缺

/**
 * 智能识别的答案来源
 */
export type AnswerSource =
  | 'ocr' // OCR 直接识别到
  | 'extracted' // 从题目中提取（如题目末尾的字母）
  | 'ai_inferred' // AI 推理得出
  | 'manual'; // 需要人工填写

/**
 * 题目分析结果
 */
export interface QuestionAnalysisResult {
  /** 推荐的知识点（按相关度排序） */
  knowledgePoints: Array<{
    name: string;
    score: number;
  }>;
  /** 推荐的题目类型 */
  suggestedType: SuggestedQuestionType;
  /** 数据库兼容的题目类型 */
  dbType: QuestionType;
  /** 类型判断置信度 */
  typeConfidence: number;
  /** 智能识别的答案 */
  extractedAnswer?: string[];
  /** 答案来源 */
  answerSource?: AnswerSource;
  /** 答案置信度 */
  answerConfidence?: number;
  /** 题目完整性 */
  completeness: QuestionCompleteness;
  /** 完整性问题描述 */
  completenessIssues?: string[];
  /** LLM 生成的答案解析 */
  llmExplanation?: string;
}

/**
 * LLM 生成的知识点和答案
 */
export interface LlmAnalysisResult {
  /** 生成的知识点列表 */
  knowledgePoints: string[];
  /** AI 推荐的答案 */
  suggestedAnswer?: string[];
  /** 答案解析 */
  explanation?: string;
  /** 置信度说明 */
  confidence: string;
}

/**
 * 科目分类结果
 */
export interface SubjectClassification {
  /** 主科目（如：生理学、病理学） */
  subject: string;
  /** 知识点路径（层级结构） */
  knowledgePointPath: string[];
  /** 置信度 */
  confidence: number;
}

/**
 * 医学科目预定义分类
 */
export const MEDICAL_SUBJECT_CATEGORIES = {
  生理学: [
    '细胞生理',
    '血液',
    '循环系统',
    '呼吸系统',
    '消化系统',
    '能量代谢',
    '泌尿系统',
    '感觉器官',
    '神经系统',
    '内分泌',
  ],
  生物化学: [
    '氨基酸与蛋白质',
    '核酸',
    '酶',
    '糖代谢',
    '脂代谢',
    '氨基酸代谢',
    'DNA复制',
    'RNA转录',
    '蛋白质合成',
    '基因表达调控',
  ],
  病理学: [
    '细胞损伤',
    '炎症',
    '肿瘤',
    '心血管病理',
    '呼吸系统病理',
    '消化系统病理',
    '泌尿系统病理',
    '内分泌病理',
    '淋巴造血系统',
  ],
  内科学: [
    '呼吸内科',
    '心血管内科',
    '消化内科',
    '肾内科',
    '血液内科',
    '内分泌科',
    '风湿免疫',
  ],
  外科学: ['普通外科', '骨科', '泌尿外科', '神经外科', '胸外科', '烧伤整形'],
  诊断学: ['症状学', '体格检查', '实验室检查', '影像学检查', '心电图'],
  药理学: [
    '抗菌药物',
    '心血管药物',
    '消化系统药物',
    '内分泌药物',
    '抗肿瘤药物',
  ],
} as const;

/**
 * AI 分析服务
 * 使用 SiliconFlow 的模型进行智能分析：
 * - BAAI/bge-reranker-v2-m3: 知识点匹配（需要已有知识点）
 * - Qwen/DeepSeek: 智能生成知识点和答案（联网推理）
 */
@Injectable()
export class AiAnalysisService {
  private readonly logger = new Logger(AiAnalysisService.name);
  private readonly apiKey: string;
  private readonly baseUrl = 'https://api.siliconflow.cn/v1';
  private readonly rerankModel = 'BAAI/bge-reranker-v2-m3';
  // 使用免费的 Qwen 模型进行智能分析
  private readonly llmModel = 'Qwen/Qwen2.5-7B-Instruct';

  constructor(private readonly configService: ConfigService) {
    this.apiKey = this.configService.get<string>('SILICONFLOW_API_KEY') || '';
    if (!this.apiKey) {
      this.logger.warn('SILICONFLOW_API_KEY 未配置，AI 分析功能将不可用');
    } else {
      this.logger.log('SiliconFlow API 已配置，AI 分析功能可用');
    }
  }

  /**
   * 检查 API Key 是否已配置
   */
  isConfigured(): boolean {
    return !!this.apiKey;
  }

  /**
   * 分析题目，推荐知识点和题目类型
   * @param questionContent 题目内容
   * @param options 选项内容
   * @param knowledgePointList 可用的知识点列表（可为空，将使用 LLM 生成）
   * @param existingAnswer 已有的答案（如果有）
   */
  async analyzeQuestion(
    questionContent: string,
    options: Record<string, string>,
    knowledgePointList: string[],
    existingAnswer?: string[],
  ): Promise<QuestionAnalysisResult> {
    this.logger.log(`开始分析题目: ${questionContent.substring(0, 50)}...`);

    // 1. 分析题目类型
    const suggestedType = this.analyzeQuestionType(questionContent, options);
    const dbType = this.toDbType(suggestedType);

    // 2. 检测题目完整性
    const completenessResult = this.checkCompleteness(
      questionContent,
      options,
      existingAnswer,
    );

    // 3. 智能识别答案（规则提取）
    let answerResult = this.extractAnswer(
      questionContent,
      options,
      existingAnswer,
    );

    // 4. 知识点分析和解析生成
    let knowledgePoints: Array<{ name: string; score: number }> = [];
    let llmExplanation: string | undefined;

    if (this.apiKey) {
      // 始终调用 LLM 生成解析和推荐答案
      this.logger.log('调用 LLM 生成解析和分析...');
      try {
        const llmResult = await this.analyzeWithLlm(questionContent, options);

        // 保存 LLM 生成的解析
        llmExplanation = llmResult.explanation;
        this.logger.log(`LLM 生成解析: ${llmExplanation?.substring(0, 50)}...`);

        // 如果没有答案且 LLM 推荐了答案，使用 LLM 的答案
        if (
          answerResult.source === 'manual' &&
          llmResult.suggestedAnswer?.length
        ) {
          answerResult = {
            answer: llmResult.suggestedAnswer,
            source: 'ai_inferred',
            confidence:
              llmResult.confidence === '高'
                ? 0.9
                : llmResult.confidence === '中'
                  ? 0.7
                  : 0.5,
          };
          this.logger.log(
            `LLM 推荐答案: ${llmResult.suggestedAnswer.join(', ')} (置信度: ${llmResult.confidence})`,
          );
        }

        // 知识点处理
        if (knowledgePointList.length > 0) {
          // 有预设知识点，使用 Rerank 匹配
          try {
            knowledgePoints = await this.matchKnowledgePoints(
              questionContent,
              knowledgePointList,
            );
            this.logger.log(
              `知识点匹配结果: ${knowledgePoints.map((k) => k.name).join(', ')}`,
            );
          } catch (error) {
            this.logger.error('知识点匹配失败，使用 LLM 生成的知识点:', error);
            // 回退到 LLM 生成的知识点
            knowledgePoints = llmResult.knowledgePoints.map((name, index) => ({
              name,
              score: 1.0 - index * 0.1,
            }));
          }
        } else {
          // 没有预设知识点，使用 LLM 生成的知识点
          knowledgePoints = llmResult.knowledgePoints.map((name, index) => ({
            name,
            score: 1.0 - index * 0.1,
          }));
          this.logger.log(
            `LLM 生成知识点: ${llmResult.knowledgePoints.join(', ')}`,
          );
        }
      } catch (error) {
        this.logger.error('LLM 分析失败:', error);
      }
    } else {
      this.logger.log('API Key 未配置，跳过 AI 分析');
    }

    return {
      knowledgePoints,
      suggestedType,
      dbType,
      typeConfidence: this.calculateTypeConfidence(
        questionContent,
        options,
        suggestedType,
      ),
      extractedAnswer: answerResult.answer,
      answerSource: answerResult.source,
      answerConfidence: answerResult.confidence,
      completeness: completenessResult.status,
      completenessIssues: completenessResult.issues,
      llmExplanation,
    };
  }

  /**
   * 检测题目完整性
   */
  private checkCompleteness(
    content: string,
    options: Record<string, string>,
    existingAnswer?: string[],
  ): { status: QuestionCompleteness; issues: string[] } {
    const issues: string[] = [];
    const optionKeys = Object.keys(options);

    // 检查题目内容
    if (!content || content === '（题目内容待补充）' || content.length < 5) {
      issues.push('题目内容缺失或过短');
    }

    // 检查选项完整性
    if (optionKeys.length === 0) {
      issues.push('没有选项');
    } else if (optionKeys.length < 2) {
      issues.push('选项数量不足（少于2个）');
    } else {
      // 检查选项是否连续（A, B, C, D）
      const expectedOptions = ['A', 'B', 'C', 'D', 'E'].slice(
        0,
        optionKeys.length,
      );
      const sortedKeys = optionKeys.sort();
      const hasGap = !expectedOptions.every((opt, i) => sortedKeys[i] === opt);
      if (hasGap) {
        issues.push(
          `选项不连续，缺少: ${expectedOptions.filter((o) => !optionKeys.includes(o)).join(', ')}`,
        );
      }
    }

    // 检查答案
    if (!existingAnswer || existingAnswer.length === 0) {
      issues.push('缺少答案');
    }

    // 判断完整性状态
    let status: QuestionCompleteness;
    if (issues.length === 0) {
      status = 'complete';
    } else if (issues.some((i) => i.includes('题目内容'))) {
      status = 'missing_content';
    } else if (issues.some((i) => i.includes('选项'))) {
      status = 'missing_options';
    } else if (issues.length === 1 && issues[0] === '缺少答案') {
      status = 'missing_answer';
    } else {
      status = 'incomplete';
    }

    return { status, issues };
  }

  /**
   * 智能识别答案（规则提取）
   * 支持单选和多选答案格式：B, ABC, A、B、C 等
   */
  private extractAnswer(
    content: string,
    options: Record<string, string>,
    existingAnswer?: string[],
  ): { answer?: string[]; source: AnswerSource; confidence: number } {
    // 如果已有答案，直接返回
    if (existingAnswer && existingAnswer.length > 0) {
      return { answer: existingAnswer, source: 'ocr', confidence: 1.0 };
    }

    const optionKeys = Object.keys(options).map((k) => k.toUpperCase());

    // 方法1: 从题目末尾提取（支持单选和多选）
    // 匹配 "...是ABC" "...为BCD" "...是A、B、C" 等格式
    const endMatch = content.match(/[是为]([A-Ea-e][、,，A-Ea-e]*)$/i);
    if (endMatch) {
      // 标准化答案：去除分隔符，拆分为数组
      const answerStr = endMatch[1].toUpperCase().replace(/[、,，]/g, '');
      const answerLetters = answerStr
        .split('')
        .filter((letter) => optionKeys.includes(letter));
      if (answerLetters.length > 0) {
        this.logger.log(`从题目末尾提取到答案: ${answerLetters.join(', ')}`);
        return { answer: answerLetters, source: 'extracted', confidence: 0.9 };
      }
    }

    // 方法2: 检查题目末尾是否有连续的选项字母（如 "...ABC" 或 "...BCD"）
    const trailingMatch = content.match(/([A-Ea-e]{2,})$/i);
    if (trailingMatch) {
      const answerLetters = trailingMatch[1]
        .toUpperCase()
        .split('')
        .filter((letter) => optionKeys.includes(letter));
      if (answerLetters.length >= 2) {
        this.logger.log(
          `从题目末尾提取到多选答案: ${answerLetters.join(', ')}`,
        );
        return { answer: answerLetters, source: 'extracted', confidence: 0.85 };
      }
    }

    // 方法3: 检查题目中是否有孤立的选项字母
    const isolatedMatch = content.match(/\b([A-Ea-e])\b(?!\s*[.、．])/gi);
    if (isolatedMatch) {
      const lastMatch = isolatedMatch[isolatedMatch.length - 1].toUpperCase();
      if (optionKeys.includes(lastMatch)) {
        // 验证这个字母不是选项内容的一部分
        const isPartOfOption = Object.values(options).some((opt) =>
          opt.toUpperCase().includes(lastMatch),
        );
        if (!isPartOfOption) {
          this.logger.log(`从题目中提取到可能的答案: ${lastMatch}`);
          return { answer: [lastMatch], source: 'extracted', confidence: 0.7 };
        }
      }
    }

    // 无法提取答案
    return { source: 'manual', confidence: 0 };
  }

  /**
   * 将建议类型转换为数据库兼容类型
   */
  private toDbType(suggestedType: SuggestedQuestionType): QuestionType {
    switch (suggestedType) {
      case 'multiple_choice':
        return QuestionType.MULTIPLE_CHOICE;
      case 'single_choice':
      case 'true_false':
      case 'fill_blank':
      case 'short_answer':
      default:
        return QuestionType.SINGLE_CHOICE;
    }
  }

  /**
   * 使用 Rerank API 匹配知识点
   * @param query 题目内容
   * @param knowledgePoints 知识点列表
   */
  async matchKnowledgePoints(
    query: string,
    knowledgePoints: string[],
  ): Promise<Array<{ name: string; score: number }>> {
    if (!this.apiKey) {
      this.logger.warn('API Key 未配置，跳过知识点匹配');
      return [];
    }

    if (knowledgePoints.length === 0) {
      return [];
    }

    this.logger.log(
      `开始知识点匹配，题目长度: ${query.length}，候选知识点: ${knowledgePoints.length} 个`,
    );

    try {
      const response = await fetch(`${this.baseUrl}/rerank`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: this.rerankModel,
          query: query,
          documents: knowledgePoints,
          top_n: Math.min(5, knowledgePoints.length), // 返回最多5个最相关的知识点
          return_documents: true,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Rerank API 错误: ${response.status} - ${errorText}`);
      }

      const data = (await response.json()) as RerankResponse;
      this.logger.log(
        `知识点匹配完成，消耗 token: ${data.tokens?.input_tokens || 0}`,
      );

      // 返回相关度 > 0.3 的知识点
      return data.results
        .filter((r) => r.relevance_score > 0.3)
        .map((r) => ({
          name: r.document.text,
          score: r.relevance_score,
        }));
    } catch (error) {
      this.logger.error('Rerank API 调用失败:', error);
      throw error;
    }
  }

  /**
   * 使用 LLM 智能分析题目（不需要预设知识点）
   * - 自动生成相关知识点
   * - 智能推理答案
   * - 生成答案解析
   */
  async analyzeWithLlm(
    content: string,
    options: Record<string, string>,
  ): Promise<LlmAnalysisResult> {
    if (!this.apiKey) {
      return {
        knowledgePoints: [],
        confidence: '未配置 API Key',
      };
    }

    const optionsText = Object.entries(options)
      .map(([key, value]) => `${key}. ${value}`)
      .join('\n');

    const prompt = `你是一个教育领域的专家。请分析以下选择题，并提供：
1. 这道题涉及的知识点（1-3个，简洁准确）
2. 你认为的正确答案
3. 简短的答案解析

题目：${content}

选项：
${optionsText}

请用以下JSON格式回复（不要包含其他内容）：
{
  "knowledgePoints": ["知识点1", "知识点2"],
  "answer": ["A"],
  "explanation": "答案解析...",
  "confidence": "高/中/低"
}`;

    try {
      this.logger.log('调用 LLM 进行智能分析...');

      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: this.llmModel,
          messages: [
            {
              role: 'system',
              content:
                '你是一个专业的教育分析助手，擅长分析试题、识别知识点和推理答案。请始终用JSON格式回复。',
            },
            {
              role: 'user',
              content: prompt,
            },
          ],
          temperature: 0.3,
          max_tokens: 500,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        this.logger.error(`LLM API 错误: ${response.status} - ${errorText}`);
        throw new Error(`LLM API 错误: ${response.status}`);
      }

      const data = (await response.json()) as {
        choices: Array<{ message: { content: string } }>;
      };

      const content_response = data.choices[0]?.message?.content || '';
      this.logger.log(`LLM 响应: ${content_response.substring(0, 200)}...`);

      // 解析 JSON 响应
      try {
        // 尝试提取 JSON
        const jsonMatch = content_response.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]) as {
            knowledgePoints?: string[];
            answer?: string[];
            explanation?: string;
            confidence?: string;
          };

          return {
            knowledgePoints: parsed.knowledgePoints || [],
            suggestedAnswer: parsed.answer,
            explanation: parsed.explanation,
            confidence: parsed.confidence || '中',
          };
        }
      } catch {
        this.logger.warn('解析 LLM 响应失败，使用原始文本');
      }

      return {
        knowledgePoints: [],
        explanation: content_response,
        confidence: '低',
      };
    } catch (error) {
      this.logger.error('LLM 分析失败:', error);
      return {
        knowledgePoints: [],
        confidence: '分析失败',
      };
    }
  }

  /**
   * 分析题目类型（基于规则）
   */
  private analyzeQuestionType(
    content: string,
    options: Record<string, string>,
  ): SuggestedQuestionType {
    const optionCount = Object.keys(options).length;
    const contentLower = content.toLowerCase();

    // 判断题特征
    if (
      contentLower.includes('是否') ||
      contentLower.includes('对错') ||
      contentLower.includes('正确与否') ||
      (optionCount === 2 && this.isTrueFalseOptions(options))
    ) {
      return 'true_false';
    }

    // 填空题特征
    if (
      content.includes('____') ||
      content.includes('（  ）') ||
      content.includes('(  )') ||
      content.includes('___')
    ) {
      return 'fill_blank';
    }

    // 简答题特征
    if (
      contentLower.includes('简述') ||
      contentLower.includes('论述') ||
      contentLower.includes('分析') ||
      contentLower.includes('说明') ||
      optionCount === 0
    ) {
      return 'short_answer';
    }

    // 多选题特征
    if (
      contentLower.includes('多选') ||
      contentLower.includes('可多选') ||
      contentLower.includes('选出所有') ||
      contentLower.includes('哪些')
    ) {
      return 'multiple_choice';
    }

    // 默认单选题
    if (optionCount >= 2) {
      return 'single_choice';
    }

    return 'short_answer';
  }

  /**
   * 判断选项是否为判断题选项
   */
  private isTrueFalseOptions(options: Record<string, string>): boolean {
    const values = Object.values(options).map((v) => v.toLowerCase().trim());
    const trueFalsePairs = [
      ['对', '错'],
      ['正确', '错误'],
      ['是', '否'],
      ['true', 'false'],
      ['√', '×'],
      ['t', 'f'],
    ];

    return trueFalsePairs.some(
      (pair) => values.includes(pair[0]) && values.includes(pair[1]),
    );
  }

  /**
   * 计算类型判断置信度
   */
  private calculateTypeConfidence(
    content: string,
    options: Record<string, string>,
    type: SuggestedQuestionType,
  ): number {
    const optionCount = Object.keys(options).length;

    switch (type) {
      case 'true_false':
        return this.isTrueFalseOptions(options) ? 0.95 : 0.7;
      case 'fill_blank':
        return content.includes('____') ? 0.95 : 0.8;
      case 'single_choice':
        return optionCount >= 3 ? 0.9 : 0.7;
      case 'multiple_choice':
        return content.includes('多选') ? 0.95 : 0.75;
      case 'short_answer':
        return optionCount === 0 ? 0.9 : 0.6;
      default:
        return 0.5;
    }
  }

  /**
   * 批量分析题目
   */
  async analyzeQuestions(
    questions: Array<{
      content: string;
      options: Record<string, string>;
      answer?: string[];
    }>,
    knowledgePointList: string[],
  ): Promise<QuestionAnalysisResult[]> {
    this.logger.log(`开始批量分析 ${questions.length} 道题目`);
    const results: QuestionAnalysisResult[] = [];

    for (const question of questions) {
      try {
        const result = await this.analyzeQuestion(
          question.content,
          question.options,
          knowledgePointList,
          question.answer,
        );
        results.push(result);
      } catch (error) {
        this.logger.error(
          `分析题目失败: ${question.content.substring(0, 50)}...`,
          error,
        );
        // 返回默认结果
        const suggestedType = this.analyzeQuestionType(
          question.content,
          question.options,
        );
        const completenessResult = this.checkCompleteness(
          question.content,
          question.options,
          question.answer,
        );
        results.push({
          knowledgePoints: [],
          suggestedType,
          dbType: this.toDbType(suggestedType),
          typeConfidence: 0.5,
          completeness: completenessResult.status,
          completenessIssues: completenessResult.issues,
        });
      }
    }

    this.logger.log(`批量分析完成，共 ${results.length} 道题目`);
    return results;
  }

  /**
   * 自动分类题目到科目和知识点
   * 基于题目内容使用关键词匹配 + LLM 分析
   */
  async classifyQuestion(
    content: string,
    options: Record<string, string>,
  ): Promise<SubjectClassification> {
    const fullText = `${content} ${Object.values(options).join(' ')}`;

    // 第一步：使用关键词快速匹配
    const keywordResult = this.classifyByKeywords(fullText);
    if (keywordResult.confidence > 0.8) {
      return keywordResult;
    }

    // 第二步：调用 LLM 进行精确分类
    if (this.apiKey) {
      try {
        const llmResult = await this.classifyWithLlm(content, options);
        if (llmResult) {
          return llmResult;
        }
      } catch {
        this.logger.warn('LLM 分类失败，使用关键词结果');
      }
    }

    return keywordResult;
  }

  /**
   * 基于关键词分类
   */
  private classifyByKeywords(text: string): SubjectClassification {
    const textLower = text.toLowerCase();

    // 关键词映射表
    const keywordMap: Record<
      string,
      { subject: string; subCategory: string; keywords: string[] }[]
    > = {
      生理学: [
        {
          subject: '生理学',
          subCategory: '循环系统',
          keywords: [
            '心脏',
            '血压',
            '心率',
            '心动过速',
            '血管',
            '动脉',
            '静脉',
            '心房',
            '心室',
          ],
        },
        {
          subject: '生理学',
          subCategory: '呼吸系统',
          keywords: ['呼吸', '肺', '气体交换', '通气', '氧分压', '二氧化碳'],
        },
        {
          subject: '生理学',
          subCategory: '消化系统',
          keywords: [
            '胃液',
            '消化液',
            '胰液',
            '胆汁',
            '唾液',
            '消化酶',
            '胃',
            '肠',
          ],
        },
        {
          subject: '生理学',
          subCategory: '内分泌',
          keywords: ['激素', '生长激素', '甲状腺', '胰岛素', '肾上腺', '垂体'],
        },
        {
          subject: '生理学',
          subCategory: '血液',
          keywords: ['红细胞', '白细胞', '血小板', '血红蛋白', '比容', '凝血'],
        },
        {
          subject: '生理学',
          subCategory: '感觉器官',
          keywords: [
            '视网膜',
            '近视',
            '远视',
            '听骨链',
            '耳蜗',
            '视觉',
            '听觉',
          ],
        },
        {
          subject: '生理学',
          subCategory: '泌尿系统',
          keywords: ['肾脏', '尿液', '肾小球', '肾小管', '排泄'],
        },
        {
          subject: '生理学',
          subCategory: '能量代谢',
          keywords: ['代谢', '散热', '基础代谢', '体温', '能量'],
        },
      ],
      生物化学: [
        {
          subject: '生物化学',
          subCategory: '氨基酸与蛋白质',
          keywords: [
            '氨基酸',
            '蛋白质',
            '甘氨酸',
            '谷氨酸',
            '缬氨酸',
            '等电点',
            '电泳',
          ],
        },
        {
          subject: '生物化学',
          subCategory: '核酸',
          keywords: [
            'dna',
            'rna',
            '核苷酸',
            '核酸',
            '碱基',
            '腺嘌呤',
            '胸腺嘧啶',
            'rrna',
            'mrna',
            'trna',
          ],
        },
        {
          subject: '生物化学',
          subCategory: '酶',
          keywords: ['酶', '催化', '活化能', '底物', '辅酶', '聚合酶'],
        },
        {
          subject: '生物化学',
          subCategory: '基因表达调控',
          keywords: [
            '转录',
            '翻译',
            '密码子',
            '操纵子',
            '核糖体',
            '肽酰转移酶',
          ],
        },
        {
          subject: '生物化学',
          subCategory: 'DNA复制',
          keywords: ['复制', '冈崎片段', '引物', '模板链'],
        },
      ],
      病理学: [
        {
          subject: '病理学',
          subCategory: '炎症',
          keywords: [
            '炎症',
            '炎性',
            '渗出',
            '中性粒细胞',
            '急性炎症',
            '慢性炎症',
          ],
        },
        {
          subject: '病理学',
          subCategory: '肿瘤',
          keywords: ['肿瘤', '癌', '恶性', '良性', '转移', '淋巴瘤', '癌变'],
        },
        {
          subject: '病理学',
          subCategory: '心血管病理',
          keywords: ['动脉粥样硬化', '脂纹', '心肌炎', '心包炎', 'aschoff'],
        },
        {
          subject: '病理学',
          subCategory: '细胞损伤',
          keywords: ['坏死', '凋亡', '变性', '萎缩', '肥大', '水肿'],
        },
      ],
      内科学: [
        {
          subject: '内科学',
          subCategory: '消化内科',
          keywords: [
            '溃疡',
            '胃炎',
            '肝硬化',
            '腹水',
            '食管静脉曲张',
            '消化道出血',
          ],
        },
        {
          subject: '内科学',
          subCategory: '血液内科',
          keywords: ['贫血', '白血病', '血小板', '骨髓', '溶血'],
        },
        {
          subject: '内科学',
          subCategory: '心血管内科',
          keywords: ['心绞痛', '心肌梗死', '心衰', '高血压', '心律失常'],
        },
        {
          subject: '内科学',
          subCategory: '呼吸内科',
          keywords: ['哮喘', '肺炎', '气胸', '慢性支气管炎', 'copd'],
        },
        {
          subject: '内科学',
          subCategory: '内分泌科',
          keywords: ['糖尿病', '甲亢', '甲减', '尿崩症', '痛风'],
        },
        {
          subject: '内科学',
          subCategory: '肾内科',
          keywords: ['肾炎', '肾病综合征', '尿路感染', '肾功能'],
        },
      ],
      外科学: [
        {
          subject: '外科学',
          subCategory: '普通外科',
          keywords: ['阑尾', '胆囊', '疝', '乳腺', '甲状腺切除', '胃切除'],
        },
        {
          subject: '外科学',
          subCategory: '骨科',
          keywords: ['骨折', '脱位', '关节', '脊柱', '骨髓炎'],
        },
        {
          subject: '外科学',
          subCategory: '泌尿外科',
          keywords: ['前列腺', '结石', '膀胱', '尿道损伤'],
        },
      ],
      诊断学: [
        {
          subject: '诊断学',
          subCategory: '实验室检查',
          keywords: ['血常规', '尿常规', '生化检查', '血气分析'],
        },
        {
          subject: '诊断学',
          subCategory: '影像学检查',
          keywords: ['x线', 'ct', 'mri', 'b超', '造影'],
        },
      ],
    };

    let bestMatch: SubjectClassification = {
      subject: '综合医学',
      knowledgePointPath: ['未分类'],
      confidence: 0.3,
    };

    for (const [, categories] of Object.entries(keywordMap)) {
      for (const category of categories) {
        let matchCount = 0;
        for (const keyword of category.keywords) {
          if (textLower.includes(keyword.toLowerCase())) {
            matchCount++;
          }
        }
        if (matchCount > 0) {
          const confidence = Math.min(0.5 + matchCount * 0.15, 0.95);
          if (confidence > bestMatch.confidence) {
            bestMatch = {
              subject: category.subject,
              knowledgePointPath: [category.subject, category.subCategory],
              confidence,
            };
          }
        }
      }
    }

    return bestMatch;
  }

  /**
   * 使用 LLM 进行精确分类
   */
  private async classifyWithLlm(
    content: string,
    options: Record<string, string>,
  ): Promise<SubjectClassification | null> {
    const optionsText = Object.entries(options)
      .map(([key, value]) => `${key}. ${value}`)
      .join('\n');

    const subjectList = Object.keys(MEDICAL_SUBJECT_CATEGORIES).join('、');

    const prompt = `请分析以下医学题目，判断它属于哪个学科分类和具体知识点。

题目：${content}

选项：
${optionsText}

可选学科：${subjectList}

请用以下JSON格式回复：
{
  "subject": "学科名称",
  "knowledgePointPath": ["一级分类", "二级分类", "具体知识点"],
  "confidence": 0.9
}`;

    try {
      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: this.llmModel,
          messages: [
            {
              role: 'system',
              content:
                '你是一个医学教育专家，擅长对医学试题进行学科分类和知识点归类。请始终用JSON格式回复。',
            },
            {
              role: 'user',
              content: prompt,
            },
          ],
          temperature: 0.2,
          max_tokens: 300,
        }),
      });

      if (!response.ok) {
        return null;
      }

      const data = (await response.json()) as {
        choices: Array<{ message: { content: string } }>;
      };

      const contentResponse = data.choices[0]?.message?.content || '';
      const jsonMatch = contentResponse.match(/\{[\s\S]*\}/);

      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]) as SubjectClassification;
        return {
          subject: parsed.subject || '综合医学',
          knowledgePointPath: parsed.knowledgePointPath || ['未分类'],
          confidence: parsed.confidence || 0.7,
        };
      }
    } catch (error) {
      this.logger.error('LLM 分类解析失败', error);
    }

    return null;
  }

  /**
   * 批量分类题目
   */
  async classifyQuestions(
    questions: Array<{ content: string; options: Record<string, string> }>,
  ): Promise<SubjectClassification[]> {
    this.logger.log(`开始批量分类 ${questions.length} 道题目`);
    const results: SubjectClassification[] = [];

    for (const question of questions) {
      const result = await this.classifyQuestion(
        question.content,
        question.options,
      );
      results.push(result);
    }

    // 统计分类结果
    const subjectCounts: Record<string, number> = {};
    for (const result of results) {
      subjectCounts[result.subject] = (subjectCounts[result.subject] || 0) + 1;
    }
    this.logger.log(`分类完成，统计: ${JSON.stringify(subjectCounts)}`);

    return results;
  }
}
