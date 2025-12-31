import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { QuestionImportService } from './question-import.service';
import {
  ImportSourceType,
  ImportBatchStatus,
} from '../entities/question-import-batch.entity';

/**
 * OCR 识别结果接口
 */
export interface OcrResult {
  success: boolean;
  text: string;
  confidence?: number;
  errorMessage?: string;
}

/**
 * Doc2X API 响应接口
 */
interface Doc2XPreuploadResponse {
  code: string;
  data: {
    uid: string;
    url: string;
  };
}

interface Doc2XStatusResponse {
  code: string;
  data: {
    status: 'processing' | 'success' | 'failed';
    progress?: number;
    detail?: string;
    result?: Doc2XParseResult;
  };
}

interface Doc2XParseResult {
  pages: Array<{
    page_idx: number;
    page_width: number;
    page_height: number;
    md: string;
  }>;
}

/**
 * OCR 服务
 * 使用 Doc2X 智能文档解析平台进行 OCR 识别
 *
 * API 文档: https://doc2x.noedgeai.com/docs/api/v2/pdf
 * Base URL: https://v2.doc2x.noedgeai.com
 */
@Injectable()
export class OcrService {
  private readonly logger = new Logger(OcrService.name);
  private readonly baseUrl: string;
  private readonly apiKey: string;

  constructor(
    private readonly importService: QuestionImportService,
    private readonly configService: ConfigService,
  ) {
    this.baseUrl = this.configService.get<string>(
      'DOC2X_BASE_URL',
      'https://v2.doc2x.noedgeai.com',
    );
    this.apiKey = this.configService.get<string>('DOC2X_API_KEY', '');
  }

  /**
   * 检查 API Key 是否配置
   */
  private checkApiKey(): void {
    if (!this.apiKey) {
      throw new Error('DOC2X_API_KEY 未配置，请在 .env 文件中设置');
    }
  }

  /**
   * 获取请求头
   */
  private getHeaders(): Record<string, string> {
    return {
      Authorization: `Bearer ${this.apiKey}`,
      'Content-Type': 'application/json',
    };
  }

  /**
   * 创建带超时的 AbortController
   */
  private createTimeoutController(timeoutMs: number): AbortController {
    const controller = new AbortController();
    setTimeout(() => controller.abort(), timeoutMs);
    return controller;
  }

  /**
   * 步骤1: 获取预上传 URL
   */
  private async preupload(): Promise<{ uid: string; url: string }> {
    this.logger.log(
      `调用 Doc2X preupload API: ${this.baseUrl}/api/v2/parse/preupload`,
    );

    const controller = this.createTimeoutController(30000); // 30秒超时
    const response = await fetch(`${this.baseUrl}/api/v2/parse/preupload`, {
      method: 'POST',
      headers: this.getHeaders(),
      signal: controller.signal,
    });

    this.logger.log(`preupload 响应状态: ${response.status}`);

    if (!response.ok) {
      const errorText = await response.text();
      this.logger.error(
        `preupload 失败: ${response.status} ${response.statusText}, body: ${errorText}`,
      );
      throw new Error(`预上传失败: ${response.status} ${response.statusText}`);
    }

    const data = (await response.json()) as Doc2XPreuploadResponse & {
      msg?: string;
    };
    this.logger.log(`preupload 响应: code=${data.code}`);

    if (data.code !== 'success') {
      // 提供更友好的错误信息
      let errorMsg = data.msg || data.code;
      if (data.code === 'parse_quota_limit') {
        errorMsg = 'Doc2X 解析额度不足，请充值或更换 API Key';
      } else if (data.code === 'invalid_token') {
        errorMsg = 'Doc2X API Key 无效，请检查配置';
      }
      throw new Error(errorMsg);
    }

    return data.data;
  }

  /**
   * 步骤2: 上传文件到预签名 URL
   */
  private async uploadFile(url: string, fileBuffer: Buffer): Promise<void> {
    this.logger.log(
      `上传文件到预签名 URL, 文件大小: ${fileBuffer.length} bytes`,
    );

    const controller = this.createTimeoutController(120000); // 2分钟超时（大文件需要更长时间）
    const response = await fetch(url, {
      method: 'PUT',
      body: new Uint8Array(fileBuffer),
      signal: controller.signal,
    });

    this.logger.log(`文件上传响应状态: ${response.status}`);

    if (!response.ok) {
      const errorText = await response.text();
      this.logger.error(`文件上传失败: ${response.status}, body: ${errorText}`);
      throw new Error(
        `文件上传失败: ${response.status} ${response.statusText}`,
      );
    }
  }

  /**
   * 步骤3: 轮询解析状态
   */
  private async pollStatus(
    uid: string,
    maxRetries: number = 60,
    intervalMs: number = 3000,
  ): Promise<Doc2XParseResult> {
    this.logger.log(
      `[OCR] 开始轮询状态, uid: ${uid}, 最大重试: ${maxRetries}次`,
    );

    for (let i = 0; i < maxRetries; i++) {
      try {
        const controller = this.createTimeoutController(30000); // 30秒超时
        const response = await fetch(
          `${this.baseUrl}/api/v2/parse/status?uid=${uid}`,
          {
            method: 'GET',
            headers: this.getHeaders(),
            signal: controller.signal,
          },
        );

        if (!response.ok) {
          throw new Error(
            `获取状态失败: ${response.status} ${response.statusText}`,
          );
        }

        const data = (await response.json()) as Doc2XStatusResponse & {
          msg?: string;
        };
        this.logger.log(`[OCR] 状态响应: ${JSON.stringify(data)}`);

        // 检查 API 级别错误
        if (data.code !== 'success') {
          // 解析错误，提供更友好的提示
          let errorMsg = data.msg || data.code;
          if (data.code === 'parse_error') {
            errorMsg =
              'PDF 解析失败，可能原因：文件损坏、加密、或格式不支持。请尝试使用其他 PDF 文件。';
          }
          throw new Error(errorMsg);
        }

        const status = data.data.status;
        const progress = data.data.progress || 0;
        const detail = data.data.detail || '';
        this.logger.log(
          `[OCR] 轮询 ${i + 1}/${maxRetries}: 状态=${status}, 进度=${progress}%, 详情=${detail}`,
        );

        if (status === 'success') {
          if (!data.data.result) {
            throw new Error('解析成功但未返回结果');
          }
          return data.data.result;
        } else if (status === 'failed') {
          throw new Error(
            `Doc2X 解析失败: ${detail || '文件无法解析，请检查 PDF 格式'}`,
          );
        }

        // 等待后继续轮询
        await this.sleep(intervalMs);
      } catch (error) {
        // 如果是超时或网络错误，继续重试
        if (error instanceof Error && error.name === 'AbortError') {
          this.logger.warn(`[OCR] 轮询 ${i + 1} 超时，继续重试...`);
          continue;
        }
        throw error;
      }
    }

    throw new Error(`Doc2X 解析超时，已重试 ${maxRetries} 次`);
  }

  /**
   * 睡眠函数
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * 将 Doc2X 结果转换为 Markdown 文本
   */
  private resultToMarkdown(result: Doc2XParseResult): string {
    return result.pages.map((page) => page.md).join('\n\n---\n\n');
  }

  /**
   * 处理文件 OCR（图片或 PDF）
   * @param fileBase64 Base64 编码的文件
   * @returns OCR 识别结果
   */
  async processFile(fileBase64: string): Promise<OcrResult> {
    this.logger.log(`[OCR] processFile 开始, 内容长度: ${fileBase64.length}`);
    this.checkApiKey();
    this.logger.log(`[OCR] API Key 验证通过`);

    try {
      // 1. 获取预上传 URL
      this.logger.log(`[OCR] 步骤1: 获取预上传 URL...`);
      const { uid, url } = await this.preupload();
      this.logger.log(`[OCR] 获取预上传 URL 成功, uid: ${uid}`);

      // 2. 上传文件
      this.logger.log(`[OCR] 步骤2: 上传文件...`);
      const fileBuffer = Buffer.from(fileBase64, 'base64');
      await this.uploadFile(url, fileBuffer);
      this.logger.log(`[OCR] 文件上传成功`);

      // 3. 轮询状态直到完成
      this.logger.log(`[OCR] 步骤3: 轮询状态...`);
      const result = await this.pollStatus(uid);
      this.logger.log(`[OCR] Doc2X OCR 处理完成`);

      // 4. 转换为 Markdown
      const markdown = this.resultToMarkdown(result);
      this.logger.log(`[OCR] Markdown 转换完成, 长度: ${markdown.length}`);

      return {
        success: true,
        text: markdown,
      };
    } catch (error) {
      this.logger.error(`[OCR] Doc2X OCR 处理失败:`, error);
      return {
        success: false,
        text: '',
        errorMessage: error instanceof Error ? error.message : 'OCR 处理失败',
      };
    }
  }

  /**
   * 处理图片 OCR
   */
  async processImage(imageBase64: string): Promise<OcrResult> {
    return this.processFile(imageBase64);
  }

  /**
   * 处理 PDF OCR
   */
  async processPdf(pdfBase64: string): Promise<OcrResult> {
    return this.processFile(pdfBase64);
  }

  /**
   * 处理导入批次的 OCR 识别
   * @param batchId 批次 ID
   */
  async processBatch(batchId: string): Promise<void> {
    this.logger.log(`[OCR] processBatch 开始: ${batchId}`);
    try {
      // 更新状态为 OCR 处理中
      this.logger.log(`[OCR] 更新状态为 ocr_processing`);
      await this.importService.updateBatchStatus(
        batchId,
        ImportBatchStatus.OCR_PROCESSING,
      );
      this.logger.log(`[OCR] 状态已更新`);

      // 获取批次文件内容
      this.logger.log(`[OCR] 获取批次文件内容...`);
      const content = await this.importService.getBatchFileContent(batchId);
      this.logger.log(
        `[OCR] 文件类型: ${content.type}, 内容长度: ${content.content?.length || 0}`,
      );

      let ocrResult: OcrResult;

      if (content.type === ImportSourceType.TEXT) {
        this.logger.log(`[OCR] 文本输入，跳过 OCR`);
        ocrResult = {
          success: true,
          text: content.content,
        };
      } else if (content.type === ImportSourceType.IMAGE) {
        this.logger.log(`[OCR] 开始处理图片...`);
        ocrResult = await this.processImage(content.content);
      } else if (content.type === ImportSourceType.PDF) {
        this.logger.log(`[OCR] 开始处理 PDF...`);
        ocrResult = await this.processPdf(content.content);
      } else {
        throw new Error(`不支持的文件类型: ${String(content.type)}`);
      }

      this.logger.log(`[OCR] 处理结果: success=${ocrResult.success}`);

      if (ocrResult.success) {
        await this.importService.updateOcrResult(batchId, ocrResult.text);
        this.logger.log(`[OCR] OCR 完成，批次: ${batchId}`);
      } else {
        const errorMsg = ocrResult.errorMessage || 'OCR 识别失败';
        this.logger.error(`[OCR] OCR 失败: ${errorMsg}`);
        await this.importService.markBatchFailed(batchId, errorMsg);
        // 抛出异常，阻止后续解析
        throw new Error(errorMsg);
      }
    } catch (error) {
      this.logger.error(`[OCR] 异常:`, error);
      const errorMsg = error instanceof Error ? error.message : 'OCR 处理异常';
      // 尝试更新状态（如果还没更新）
      try {
        await this.importService.markBatchFailed(batchId, errorMsg);
      } catch {
        // 忽略重复更新的错误
      }
      // 重新抛出异常
      throw error;
    }
  }
}
