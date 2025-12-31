import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  ParseUUIDPipe,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AgreementsService } from './agreements.service';
import { CreateAgreementDto, UpdateAgreementDto } from './dto';
import { JwtAuthGuard, RolesGuard } from '../auth/guards';
import { Roles } from '../auth/decorators';
import { UserRole } from '../users/entities/user.entity';

/**
 * 协议管理控制器（管理端）
 * 处理协议的增删改查和发布
 */
@ApiTags('协议管理')
@ApiBearerAuth()
@Controller('admin/agreements')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class AgreementsAdminController {
  constructor(private readonly agreementsService: AgreementsService) {}

  /**
   * 获取所有协议列表（含历史版本）
   * GET /admin/agreements
   */
  @Get()
  @ApiOperation({ summary: '获取协议列表' })
  async findAll() {
    const agreements = await this.agreementsService.findAll();
    return { data: agreements };
  }

  /**
   * 获取协议详情
   * GET /admin/agreements/:id
   */
  @Get(':id')
  @ApiOperation({ summary: '获取协议详情' })
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    const agreement = await this.agreementsService.findOne(id);
    return { data: agreement };
  }

  /**
   * 创建新协议
   * POST /admin/agreements
   */
  @Post()
  @ApiOperation({ summary: '创建协议' })
  async create(@Body() dto: CreateAgreementDto) {
    const agreement = await this.agreementsService.create(dto);
    return { data: agreement };
  }

  /**
   * 更新协议（仅草稿状态可更新）
   * PUT /admin/agreements/:id
   */
  @Put(':id')
  @ApiOperation({ summary: '更新协议' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateAgreementDto,
  ) {
    const agreement = await this.agreementsService.update(id, dto);
    return { data: agreement };
  }

  /**
   * 发布协议（设为当前生效版本）
   * POST /admin/agreements/:id/publish
   */
  @Post(':id/publish')
  @ApiOperation({ summary: '发布协议' })
  async publish(@Param('id', ParseUUIDPipe) id: string) {
    const agreement = await this.agreementsService.publish(id);
    return { data: agreement };
  }

  /**
   * 删除协议（仅草稿状态可删除）
   * DELETE /admin/agreements/:id
   */
  @Delete(':id')
  @ApiOperation({ summary: '删除协议' })
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.agreementsService.remove(id);
    return { success: true };
  }
}
