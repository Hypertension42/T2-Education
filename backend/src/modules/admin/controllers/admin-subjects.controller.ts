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
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { Admin } from '../../auth/decorators';
import { AdminSubjectsService } from '../services/admin-subjects.service';
import {
  QuerySubjectsDto,
  CreateSubjectDto,
  UpdateSubjectDto,
} from '../dto/admin-subject.dto';

/**
 * 管理员科目管理控制器
 */
@ApiTags('管理员-科目管理')
@ApiBearerAuth()
@Controller('admin/subjects')
@Admin()
export class AdminSubjectsController {
  constructor(private readonly adminSubjectsService: AdminSubjectsService) {}

  /**
   * 获取科目列表
   */
  @Get()
  @ApiOperation({ summary: '获取科目列表' })
  findAll(@Query() query: QuerySubjectsDto) {
    return this.adminSubjectsService.findAll(query);
  }

  /**
   * 获取科目统计信息
   */
  @Get('stats')
  @ApiOperation({ summary: '获取科目统计' })
  getStats() {
    return this.adminSubjectsService.getStats();
  }

  /**
   * 获取单个科目
   */
  @Get(':id')
  @ApiOperation({ summary: '获取科目详情' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminSubjectsService.findOne(id);
  }

  /**
   * 创建科目
   */
  @Post()
  @ApiOperation({ summary: '创建科目' })
  create(@Body() dto: CreateSubjectDto) {
    return this.adminSubjectsService.create(dto);
  }

  /**
   * 更新科目
   */
  @Put(':id')
  @ApiOperation({ summary: '更新科目' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateSubjectDto,
  ) {
    return this.adminSubjectsService.update(id, dto);
  }

  /**
   * 删除科目
   */
  @Delete(':id')
  @ApiOperation({ summary: '删除科目' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminSubjectsService.remove(id);
  }
}
