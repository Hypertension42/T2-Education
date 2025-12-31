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
import { AdminQuestionsService } from '../services/admin-questions.service';
import {
  QueryQuestionsDto,
  CreateQuestionDto,
  UpdateQuestionDto,
} from '../dto/admin-question.dto';

/**
 * 管理员题目管理控制器
 */
@ApiTags('管理员-题目管理')
@ApiBearerAuth()
@Controller('admin/questions')
@Admin()
export class AdminQuestionsController {
  constructor(private readonly adminQuestionsService: AdminQuestionsService) {}

  /**
   * 获取题目列表
   */
  @Get()
  @ApiOperation({ summary: '获取题目列表' })
  findAll(@Query() query: QueryQuestionsDto) {
    return this.adminQuestionsService.findAll(query);
  }

  /**
   * 获取题目统计信息
   */
  @Get('stats')
  @ApiOperation({ summary: '获取题目统计' })
  getStats() {
    return this.adminQuestionsService.getStats();
  }

  /**
   * 获取单个题目
   */
  @Get(':id')
  @ApiOperation({ summary: '获取题目详情' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminQuestionsService.findOne(id);
  }

  /**
   * 创建题目
   */
  @Post()
  @ApiOperation({ summary: '创建题目' })
  create(@Body() dto: CreateQuestionDto) {
    return this.adminQuestionsService.create(dto);
  }

  /**
   * 更新题目
   */
  @Put(':id')
  @ApiOperation({ summary: '更新题目' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateQuestionDto,
  ) {
    return this.adminQuestionsService.update(id, dto);
  }

  /**
   * 删除题目
   */
  @Delete(':id')
  @ApiOperation({ summary: '删除题目' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminQuestionsService.remove(id);
  }
}
