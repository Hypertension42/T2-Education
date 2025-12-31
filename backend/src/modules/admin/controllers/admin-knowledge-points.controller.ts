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
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
  ApiParam,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators';
import { UserRole } from '../../users/entities/user.entity';
import { AdminKnowledgePointsService } from '../services/admin-knowledge-points.service';
import {
  CreateKnowledgePointDto,
  UpdateKnowledgePointDto,
  QueryKnowledgePointsDto,
  MoveKnowledgePointDto,
} from '../dto/admin-knowledge-point.dto';

/**
 * 管理员知识点控制器
 * 提供知识点的 CRUD 和树形结构操作 API
 */
@ApiTags('管理员-知识点管理')
@ApiBearerAuth()
@Controller('admin/knowledge-points')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class AdminKnowledgePointsController {
  constructor(
    private readonly knowledgePointsService: AdminKnowledgePointsService,
  ) {}

  /**
   * 获取知识点列表
   */
  @Get()
  @ApiOperation({
    summary: '获取知识点列表',
    description: '可按科目、父节点等条件筛选',
  })
  @ApiResponse({ status: 200, description: '获取成功' })
  async findAll(@Query() query: QueryKnowledgePointsDto) {
    const data = await this.knowledgePointsService.findAll(query);
    return { data };
  }

  /**
   * 获取知识点树形结构
   */
  @Get('tree/:subjectId')
  @ApiOperation({
    summary: '获取知识点树',
    description: '获取指定科目的完整知识点树形结构',
  })
  @ApiParam({ name: 'subjectId', description: '科目ID' })
  @ApiResponse({ status: 200, description: '获取成功' })
  @ApiResponse({ status: 404, description: '科目不存在' })
  async getTree(@Param('subjectId', ParseUUIDPipe) subjectId: string) {
    const data = await this.knowledgePointsService.getTree(subjectId);
    return { data };
  }

  /**
   * 获取单个知识点
   */
  @Get(':id')
  @ApiOperation({ summary: '获取知识点详情' })
  @ApiParam({ name: 'id', description: '知识点ID' })
  @ApiResponse({ status: 200, description: '获取成功' })
  @ApiResponse({ status: 404, description: '知识点不存在' })
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    const data = await this.knowledgePointsService.findOne(id);
    return { data };
  }

  /**
   * 获取知识点及其子节点
   */
  @Get(':id/children')
  @ApiOperation({ summary: '获取知识点及其直接子节点' })
  @ApiParam({ name: 'id', description: '知识点ID' })
  @ApiResponse({ status: 200, description: '获取成功' })
  @ApiResponse({ status: 404, description: '知识点不存在' })
  async findOneWithChildren(@Param('id', ParseUUIDPipe) id: string) {
    const data = await this.knowledgePointsService.findOneWithChildren(id);
    return { data };
  }

  /**
   * 创建知识点
   */
  @Post()
  @ApiOperation({ summary: '创建知识点' })
  @ApiResponse({ status: 201, description: '创建成功' })
  @ApiResponse({ status: 400, description: '参数错误' })
  @ApiResponse({ status: 404, description: '科目或父知识点不存在' })
  @ApiResponse({ status: 409, description: '同级下已存在相同名称的知识点' })
  async create(@Body() dto: CreateKnowledgePointDto) {
    const data = await this.knowledgePointsService.create(dto);
    return { data };
  }

  /**
   * 更新知识点
   */
  @Put(':id')
  @ApiOperation({ summary: '更新知识点' })
  @ApiParam({ name: 'id', description: '知识点ID' })
  @ApiResponse({ status: 200, description: '更新成功' })
  @ApiResponse({ status: 404, description: '知识点不存在' })
  @ApiResponse({ status: 409, description: '同级下已存在相同名称的知识点' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateKnowledgePointDto,
  ) {
    const data = await this.knowledgePointsService.update(id, dto);
    return { data };
  }

  /**
   * 移动知识点
   */
  @Put(':id/move')
  @ApiOperation({
    summary: '移动知识点',
    description: '将知识点移动到新的父节点下',
  })
  @ApiParam({ name: 'id', description: '知识点ID' })
  @ApiResponse({ status: 200, description: '移动成功' })
  @ApiResponse({ status: 400, description: '不能移动到自身或子节点下' })
  @ApiResponse({ status: 404, description: '知识点不存在' })
  async move(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: MoveKnowledgePointDto,
  ) {
    const data = await this.knowledgePointsService.move(id, dto);
    return { data };
  }

  /**
   * 删除知识点
   */
  @Delete(':id')
  @ApiOperation({ summary: '删除知识点' })
  @ApiParam({ name: 'id', description: '知识点ID' })
  @ApiResponse({ status: 200, description: '删除成功' })
  @ApiResponse({ status: 404, description: '知识点不存在' })
  @ApiResponse({ status: 409, description: '存在子知识点或关联题目，无法删除' })
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.knowledgePointsService.remove(id);
    return { success: true };
  }

  /**
   * 批量创建知识点（用于初始化）
   */
  @Post('bulk/:subjectId')
  @ApiOperation({
    summary: '批量创建知识点',
    description: '用于快速初始化科目的知识点结构',
  })
  @ApiParam({ name: 'subjectId', description: '科目ID' })
  @ApiResponse({ status: 201, description: '创建成功' })
  async bulkCreate(
    @Param('subjectId', ParseUUIDPipe) subjectId: string,
    @Body() items: Array<{ name: string; children?: Array<{ name: string }> }>,
  ) {
    const data = await this.knowledgePointsService.bulkCreate(subjectId, items);
    return { data, count: data.length };
  }
}
