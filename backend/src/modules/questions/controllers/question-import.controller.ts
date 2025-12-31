import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  ParseUUIDPipe,
  UseGuards,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
  ApiParam,
  ApiConsumes,
  ApiBody,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles, CurrentUser } from '../../auth/decorators';
import { UserRole } from '../../users/entities/user.entity';
import { QuestionImportService } from '../services/question-import.service';
import { OcrService } from '../services/ocr.service';
import { QuestionParserService } from '../services/question-parser.service';
import {
  CreateTextImportDto,
  QueryImportBatchesDto,
  UpdateImportBatchDto,
  UpdateImportItemDto,
  ConfirmImportDto,
} from '../dto/question-import.dto';

/**
 * 试题导入控制器
 * 提供试题批量导入的 API 接口
 */
@ApiTags('管理员-试题导入')
@ApiBearerAuth()
@Controller('admin/question-import')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class QuestionImportController {
  constructor(
    private readonly importService: QuestionImportService,
    private readonly ocrService: OcrService,
    private readonly parserService: QuestionParserService,
  ) {}

  // ==================== 批次管理 ====================

  /**
   * 上传文件创建导入批次
   */
  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  @ApiOperation({
    summary: '上传文件创建导入批次',
    description: '支持 PDF、JPG、PNG 格式',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary', description: '试题文件' },
        name: { type: 'string', description: '批次名称（可选）' },
        subjectId: {
          type: 'string',
          format: 'uuid',
          description: '目标科目ID（可选）',
        },
      },
      required: ['file'],
    },
  })
  @ApiResponse({ status: 201, description: '创建成功' })
  @ApiResponse({ status: 400, description: '文件格式不支持或大小超限' })
  async uploadFile(
    @CurrentUser('id') adminId: string,
    @UploadedFile() file: Express.Multer.File,
    @Body('name') name?: string,
    @Body('subjectId') subjectId?: string,
  ) {
    const batch = await this.importService.createFileImportBatch(
      adminId,
      file,
      name,
      subjectId,
    );
    return { data: batch };
  }

  /**
   * 文本输入创建导入批次
   */
  @Post('text')
  @ApiOperation({
    summary: '文本输入创建导入批次',
    description: '直接输入试题文本（Markdown格式）',
  })
  @ApiResponse({ status: 201, description: '创建成功' })
  async createTextBatch(
    @CurrentUser('id') adminId: string,
    @Body() dto: CreateTextImportDto,
  ) {
    const batch = await this.importService.createTextImportBatch(adminId, dto);
    return { data: batch };
  }

  /**
   * 获取导入批次列表
   */
  @Get('batches')
  @ApiOperation({ summary: '获取导入批次列表' })
  @ApiResponse({ status: 200, description: '获取成功' })
  async findAllBatches(@Query() query: QueryImportBatchesDto) {
    const result = await this.importService.findAllBatches(query);
    return { data: result };
  }

  /**
   * 获取批次详情
   */
  @Get('batches/:id')
  @ApiOperation({ summary: '获取批次详情', description: '包含所有导入项' })
  @ApiParam({ name: 'id', description: '批次ID' })
  @ApiResponse({ status: 200, description: '获取成功' })
  @ApiResponse({ status: 404, description: '批次不存在' })
  async findBatchById(@Param('id', ParseUUIDPipe) id: string) {
    const batch = await this.importService.findBatchById(id);
    return { data: batch };
  }

  /**
   * 更新批次信息
   */
  @Put('batches/:id')
  @ApiOperation({ summary: '更新批次信息' })
  @ApiParam({ name: 'id', description: '批次ID' })
  @ApiResponse({ status: 200, description: '更新成功' })
  @ApiResponse({ status: 404, description: '批次不存在' })
  @ApiResponse({ status: 409, description: '已确认的批次不能修改' })
  async updateBatch(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateImportBatchDto,
  ) {
    const batch = await this.importService.updateBatch(id, dto);
    return { data: batch };
  }

  /**
   * 删除批次
   */
  @Delete('batches/:id')
  @ApiOperation({ summary: '删除批次' })
  @ApiParam({ name: 'id', description: '批次ID' })
  @ApiResponse({ status: 200, description: '删除成功' })
  @ApiResponse({ status: 404, description: '批次不存在' })
  @ApiResponse({ status: 409, description: '已确认的批次不能删除' })
  async deleteBatch(@Param('id', ParseUUIDPipe) id: string) {
    await this.importService.deleteBatch(id);
    return { success: true };
  }

  // ==================== 导入项管理 ====================

  /**
   * 获取单个导入项
   */
  @Get('items/:id')
  @ApiOperation({ summary: '获取导入项详情' })
  @ApiParam({ name: 'id', description: '导入项ID' })
  @ApiResponse({ status: 200, description: '获取成功' })
  @ApiResponse({ status: 404, description: '导入项不存在' })
  async findItemById(@Param('id', ParseUUIDPipe) id: string) {
    const item = await this.importService.findItemById(id);
    return { data: item };
  }

  /**
   * 更新导入项（人工编辑）
   */
  @Put('items/:id')
  @ApiOperation({ summary: '更新导入项', description: '人工编辑解析出的题目' })
  @ApiParam({ name: 'id', description: '导入项ID' })
  @ApiResponse({ status: 200, description: '更新成功' })
  @ApiResponse({ status: 404, description: '导入项不存在' })
  @ApiResponse({ status: 409, description: '已确认的批次中的项目不能修改' })
  async updateItem(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateImportItemDto,
  ) {
    const item = await this.importService.updateItem(id, dto);
    return { data: item };
  }

  /**
   * 跳过导入项
   */
  @Put('items/:id/skip')
  @ApiOperation({ summary: '跳过导入项', description: '标记该项不入库' })
  @ApiParam({ name: 'id', description: '导入项ID' })
  @ApiResponse({ status: 200, description: '操作成功' })
  @ApiResponse({ status: 404, description: '导入项不存在' })
  async skipItem(@Param('id', ParseUUIDPipe) id: string) {
    const item = await this.importService.skipItem(id);
    return { data: item };
  }

  // ==================== 解析与入库 ====================

  /**
   * 获取批次文件内容（供 OCR 服务调用）
   */
  @Get('batches/:id/content')
  @ApiOperation({
    summary: '获取批次文件内容',
    description: '返回 Base64 编码的文件内容',
  })
  @ApiParam({ name: 'id', description: '批次ID' })
  @ApiResponse({ status: 200, description: '获取成功' })
  @ApiResponse({ status: 404, description: '批次不存在' })
  async getBatchContent(@Param('id', ParseUUIDPipe) id: string) {
    const content = await this.importService.getBatchFileContent(id);
    return { data: content };
  }

  /**
   * 更新 OCR 识别结果（供 OCR 服务回调）
   */
  @Put('batches/:id/ocr-result')
  @ApiOperation({
    summary: '更新OCR识别结果',
    description: '由外部OCR服务调用',
  })
  @ApiParam({ name: 'id', description: '批次ID' })
  @ApiResponse({ status: 200, description: '更新成功' })
  async updateOcrResult(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('ocrResult') ocrResult: string,
  ) {
    const batch = await this.importService.updateOcrResult(id, ocrResult);
    return { data: batch };
  }

  /**
   * 更新解析结果（供 AI 解析服务回调）
   */
  @Put('batches/:id/parse-result')
  @ApiOperation({
    summary: '更新解析结果',
    description: '由外部AI解析服务调用',
  })
  @ApiParam({ name: 'id', description: '批次ID' })
  @ApiResponse({ status: 200, description: '更新成功' })
  async updateParseResult(
    @Param('id', ParseUUIDPipe) id: string,
    @Body()
    body: {
      parsedContent: string;
      items: Array<{
        type?: string;
        content: string;
        options?: Record<string, string>;
        answer?: string[];
        explanation?: string;
        difficulty?: string;
        knowledgePointNames?: string[];
        rawText?: string;
      }>;
    },
  ) {
    const batch = await this.importService.updateParseResult(
      id,
      body.parsedContent,
      body.items,
    );
    return { data: batch };
  }

  /**
   * 标记批次处理失败
   */
  @Put('batches/:id/fail')
  @ApiOperation({ summary: '标记批次处理失败' })
  @ApiParam({ name: 'id', description: '批次ID' })
  @ApiResponse({ status: 200, description: '更新成功' })
  async markBatchFailed(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('errorMessage') errorMessage: string,
  ) {
    const batch = await this.importService.markBatchFailed(id, errorMessage);
    return { data: batch };
  }

  /**
   * 确认入库
   */
  @Post('batches/:id/confirm')
  @ApiOperation({
    summary: '确认入库',
    description: '将解析出的题目入库到正式题库',
  })
  @ApiParam({ name: 'id', description: '批次ID' })
  @ApiResponse({ status: 200, description: '入库成功' })
  @ApiResponse({ status: 400, description: '批次尚未完成解析' })
  @ApiResponse({ status: 404, description: '批次不存在' })
  @ApiResponse({ status: 409, description: '该批次已确认入库' })
  async confirmImport(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ConfirmImportDto,
  ) {
    const result = await this.importService.confirmImport(id, dto);
    return { data: result };
  }

  // ==================== 解析触发接口 ====================

  /**
   * 触发 OCR 识别
   * 启动后台 OCR 处理，完成后自动更新批次状态
   */
  @Post('batches/:id/ocr')
  @ApiOperation({
    summary: '触发OCR识别',
    description: '异步处理，触发后返回，通过查询批次状态获取结果',
  })
  @ApiParam({ name: 'id', description: '批次ID' })
  @ApiResponse({ status: 200, description: '已触发OCR处理' })
  @ApiResponse({ status: 404, description: '批次不存在' })
  triggerOcr(@Param('id', ParseUUIDPipe) id: string) {
    // 异步触发，不等待完成
    void this.ocrService.processBatch(id).catch((err) => {
      console.error(`OCR processing failed for batch ${id}:`, err);
    });
    return { message: 'OCR 处理已触发', batchId: id };
  }

  /**
   * 触发 AI 解析
   * 启动后台 AI 解析，完成后自动更新批次状态并创建导入项
   */
  @Post('batches/:id/parse')
  @ApiOperation({
    summary: '触发AI解析',
    description: '异步处理，触发后返回，通过查询批次状态获取结果',
  })
  @ApiParam({ name: 'id', description: '批次ID' })
  @ApiResponse({ status: 200, description: '已触发AI解析' })
  @ApiResponse({ status: 404, description: '批次不存在' })
  triggerParse(@Param('id', ParseUUIDPipe) id: string) {
    // 异步触发，不等待完成
    void this.parserService.processBatch(id).catch((err) => {
      console.error(`Parse processing failed for batch ${id}:`, err);
    });
    return { message: 'AI 解析已触发', batchId: id };
  }

  /**
   * 一键处理：OCR + 解析
   * 依次执行 OCR 和解析，适用于图片/PDF 上传
   */
  @Post('batches/:id/process')
  @ApiOperation({
    summary: '一键处理',
    description: '依次执行OCR识别和AI解析',
  })
  @ApiParam({ name: 'id', description: '批次ID' })
  @ApiResponse({ status: 200, description: '已触发处理' })
  @ApiResponse({ status: 404, description: '批次不存在' })
  triggerFullProcess(@Param('id', ParseUUIDPipe) id: string) {
    // 异步执行完整处理流程
    void (async () => {
      try {
        await this.ocrService.processBatch(id);
        await this.parserService.processBatch(id);
      } catch (err) {
        console.error(`[triggerFullProcess] 处理失败 ${id}:`, err);
        // 确保批次状态被标记为失败
        try {
          await this.importService.markBatchFailed(
            id,
            err instanceof Error ? err.message : '处理异常',
          );
        } catch (updateErr) {
          console.error(`[triggerFullProcess] 更新失败状态时出错:`, updateErr);
        }
      }
    })();
    return { message: '处理已触发', batchId: id };
  }
}
