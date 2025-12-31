import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Patch,
  Body,
  Param,
  Query,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { Admin } from '../../auth/decorators';
import { AdminPackagesService } from '../services/admin-packages.service';
import {
  QueryPackagesDto,
  CreatePackageDto,
  UpdatePackageDto,
} from '../dto/admin-package.dto';

/**
 * 管理员套餐管理控制器
 */
@ApiTags('管理员-套餐管理')
@ApiBearerAuth()
@Controller('admin/packages')
@Admin()
export class AdminPackagesController {
  constructor(private readonly adminPackagesService: AdminPackagesService) {}

  /**
   * 获取套餐列表
   */
  @Get()
  @ApiOperation({ summary: '获取套餐列表' })
  findAll(@Query() query: QueryPackagesDto) {
    return this.adminPackagesService.findAll(query);
  }

  /**
   * 获取套餐统计信息
   */
  @Get('stats')
  @ApiOperation({ summary: '获取套餐统计' })
  getStats() {
    return this.adminPackagesService.getStats();
  }

  /**
   * 获取单个套餐
   */
  @Get(':id')
  @ApiOperation({ summary: '获取套餐详情' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminPackagesService.findOne(id);
  }

  /**
   * 创建套餐
   */
  @Post()
  @ApiOperation({ summary: '创建套餐' })
  create(@Body() dto: CreatePackageDto) {
    return this.adminPackagesService.create(dto);
  }

  /**
   * 更新套餐
   */
  @Put(':id')
  @ApiOperation({ summary: '更新套餐' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePackageDto,
  ) {
    return this.adminPackagesService.update(id, dto);
  }

  /**
   * 删除套餐
   */
  @Delete(':id')
  @ApiOperation({ summary: '删除套餐' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminPackagesService.remove(id);
  }

  /**
   * 切换套餐启用状态
   */
  @Patch(':id/toggle')
  @ApiOperation({ summary: '切换套餐启用状态' })
  toggleActive(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminPackagesService.toggleActive(id);
  }
}
