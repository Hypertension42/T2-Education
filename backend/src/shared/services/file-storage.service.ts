import { Injectable, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';

// Multer 文件类型 (来自 @types/multer)
type MulterFile = Express.Multer.File;

/**
 * 文件上传结果
 */
export interface UploadedFile {
  originalName: string;
  fileName: string;
  filePath: string;
  mimeType: string;
  size: number;
}

/**
 * 允许的文件类型配置
 */
export interface FileTypeConfig {
  mimeTypes: string[];
  extensions: string[];
  maxSize: number; // 字节
}

/**
 * 预定义的文件类型配置
 */
export const FILE_TYPE_CONFIGS = {
  // PDF 文件
  pdf: {
    mimeTypes: ['application/pdf'],
    extensions: ['.pdf'],
    maxSize: 50 * 1024 * 1024, // 50MB
  },
  // 图片文件
  image: {
    mimeTypes: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
    extensions: ['.jpg', '.jpeg', '.png', '.gif', '.webp'],
    maxSize: 10 * 1024 * 1024, // 10MB
  },
  // 试题导入文件（PDF + 图片）
  questionImport: {
    mimeTypes: [
      'application/pdf',
      'image/jpeg',
      'image/png',
      'image/gif',
      'image/webp',
    ],
    extensions: ['.pdf', '.jpg', '.jpeg', '.png', '.gif', '.webp'],
    maxSize: 50 * 1024 * 1024, // 50MB
  },
};

/**
 * 文件存储服务
 * 提供文件上传、存储、删除等功能
 */
@Injectable()
export class FileStorageService {
  private readonly uploadDir: string;

  constructor(private readonly configService: ConfigService) {
    // 从配置获取上传目录，默认为 uploads/
    this.uploadDir = this.configService.get<string>('UPLOAD_DIR', 'uploads');
    this.ensureDirectoryExists(this.uploadDir);
  }

  /**
   * 确保目录存在
   */
  private ensureDirectoryExists(dir: string): void {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  /**
   * 验证文件类型
   */
  validateFile(file: MulterFile, config: FileTypeConfig): void {
    // 验证 MIME 类型
    if (!config.mimeTypes.includes(file.mimetype)) {
      throw new BadRequestException(
        `不支持的文件类型: ${file.mimetype}，允许的类型: ${config.mimeTypes.join(', ')}`,
      );
    }

    // 验证文件扩展名
    const ext = path.extname(file.originalname).toLowerCase();
    if (!config.extensions.includes(ext)) {
      throw new BadRequestException(
        `不支持的文件扩展名: ${ext}，允许的扩展名: ${config.extensions.join(', ')}`,
      );
    }

    // 验证文件大小
    if (file.size > config.maxSize) {
      const maxSizeMB = (config.maxSize / 1024 / 1024).toFixed(1);
      throw new BadRequestException(
        `文件大小超出限制，最大允许 ${maxSizeMB}MB`,
      );
    }
  }

  /**
   * 保存上传的文件
   */
  async saveFile(
    file: MulterFile,
    subDir: string = '',
    config?: FileTypeConfig,
  ): Promise<UploadedFile> {
    // 验证文件（如果提供了配置）
    if (config) {
      this.validateFile(file, config);
    }

    // 生成唯一文件名
    const ext = path.extname(file.originalname).toLowerCase();
    const fileName = `${uuidv4()}${ext}`;

    // 确定存储目录
    const targetDir = subDir
      ? path.join(this.uploadDir, subDir)
      : this.uploadDir;
    this.ensureDirectoryExists(targetDir);

    // 完整文件路径
    const filePath = path.join(targetDir, fileName);

    // 写入文件
    await fs.promises.writeFile(filePath, file.buffer);

    return {
      originalName: file.originalname,
      fileName,
      filePath,
      mimeType: file.mimetype,
      size: file.size,
    };
  }

  /**
   * 保存试题导入文件
   */
  async saveQuestionImportFile(file: MulterFile): Promise<UploadedFile> {
    return this.saveFile(
      file,
      'question-imports',
      FILE_TYPE_CONFIGS.questionImport,
    );
  }

  /**
   * 读取文件内容
   */
  async readFile(filePath: string): Promise<Buffer> {
    if (!fs.existsSync(filePath)) {
      throw new BadRequestException('文件不存在');
    }
    return fs.promises.readFile(filePath);
  }

  /**
   * 读取文件为 Base64
   */
  async readFileAsBase64(filePath: string): Promise<string> {
    const buffer = await this.readFile(filePath);
    return buffer.toString('base64');
  }

  /**
   * 删除文件
   */
  async deleteFile(filePath: string): Promise<void> {
    if (fs.existsSync(filePath)) {
      await fs.promises.unlink(filePath);
    }
  }

  /**
   * 获取文件的 MIME 类型分类
   */
  getFileCategory(mimeType: string): 'pdf' | 'image' | 'unknown' {
    if (mimeType === 'application/pdf') {
      return 'pdf';
    }
    if (mimeType.startsWith('image/')) {
      return 'image';
    }
    return 'unknown';
  }

  /**
   * 获取上传目录的绝对路径
   */
  getUploadDir(): string {
    return path.resolve(this.uploadDir);
  }
}
