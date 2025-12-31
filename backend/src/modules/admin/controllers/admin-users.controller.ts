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
import { AdminUsersService } from '../services/admin-users.service';
import {
  QueryUsersDto,
  CreateUserDto,
  UpdateUserDto,
} from '../dto/admin-user.dto';

/**
 * 管理员用户管理控制器
 */
@ApiTags('管理员-用户管理')
@ApiBearerAuth()
@Controller('admin/users')
@Admin()
export class AdminUsersController {
  constructor(private readonly adminUsersService: AdminUsersService) {}

  /**
   * 获取用户列表
   */
  @Get()
  @ApiOperation({ summary: '获取用户列表' })
  findAll(@Query() query: QueryUsersDto) {
    return this.adminUsersService.findAll(query);
  }

  /**
   * 获取用户统计信息
   */
  @Get('stats')
  @ApiOperation({ summary: '获取用户统计' })
  getStats() {
    return this.adminUsersService.getStats();
  }

  /**
   * 获取单个用户
   */
  @Get(':id')
  @ApiOperation({ summary: '获取用户详情' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminUsersService.findOne(id);
  }

  /**
   * 创建用户
   */
  @Post()
  @ApiOperation({ summary: '创建用户' })
  create(@Body() dto: CreateUserDto) {
    return this.adminUsersService.create(dto);
  }

  /**
   * 更新用户
   */
  @Put(':id')
  @ApiOperation({ summary: '更新用户' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateUserDto) {
    return this.adminUsersService.update(id, dto);
  }

  /**
   * 删除用户
   */
  @Delete(':id')
  @ApiOperation({ summary: '删除用户' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminUsersService.remove(id);
  }
}
