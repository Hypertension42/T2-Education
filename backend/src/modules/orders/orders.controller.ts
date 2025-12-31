import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  ParseUUIDPipe,
  UseGuards,
  Logger,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
} from '@nestjs/swagger';
import { OrdersService } from './orders.service';
import { CreateOrderDto, QueryOrderDto } from './dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

/**
 * 订单控制器
 * 处理订单的创建、查询、取消等操作
 */
@ApiTags('订单')
@ApiBearerAuth()
@Controller('orders')
@UseGuards(JwtAuthGuard)
export class OrdersController {
  private readonly logger = new Logger(OrdersController.name);

  constructor(private readonly ordersService: OrdersService) {}

  /**
   * 创建订单
   * POST /orders
   */
  @Post()
  @ApiOperation({ summary: '创建订单', description: '创建积分充值订单' })
  @ApiResponse({ status: 201, description: '订单创建成功' })
  @ApiResponse({ status: 400, description: '参数错误' })
  async create(@CurrentUser('id') userId: string, @Body() dto: CreateOrderDto) {
    const order = await this.ordersService.create(userId, dto);
    return { data: order };
  }

  /**
   * 获取用户订单列表
   * GET /orders
   */
  @Get()
  @ApiOperation({
    summary: '获取订单列表',
    description: '获取当前用户的订单列表',
  })
  @ApiResponse({ status: 200, description: '获取成功' })
  async findAll(
    @CurrentUser('id') userId: string,
    @Query() query: QueryOrderDto,
  ) {
    this.logger.log(`[FindAll] 查询订单列表，用户ID: ${userId}`);
    const result = await this.ordersService.findByUser(userId, query);
    this.logger.log(
      `[FindAll] 订单列表查询成功，用户ID: ${userId}, 总数: ${result.total}`,
    );
    return {
      data: {
        data: result.data,
        total: result.total,
        page: query.page || 1,
        limit: query.limit || 20,
      },
    };
  }

  /**
   * 通过订单号获取订单详情
   * GET /orders/by-order-no/:orderNo
   */
  @Get('by-order-no/:orderNo')
  @ApiOperation({
    summary: '通过订单号获取订单详情',
    description: '根据订单号查询订单详情',
  })
  @ApiResponse({ status: 200, description: '获取成功' })
  @ApiResponse({ status: 404, description: '订单不存在' })
  async findByOrderNo(
    @CurrentUser('id') userId: string,
    @Param('orderNo') orderNo: string,
  ) {
    this.logger.log(`[FindByOrderNo] 查询订单: ${orderNo}, 用户ID: ${userId}`);
    const order = await this.ordersService.findByOrderNo(orderNo, userId);
    this.logger.log(
      `[FindByOrderNo] 订单查询成功: ${orderNo}, 订单ID: ${order.id}`,
    );
    return { data: order };
  }

  /**
   * 获取订单详情
   * GET /orders/:id
   */
  @Get(':id')
  @ApiOperation({ summary: '获取订单详情' })
  @ApiResponse({ status: 200, description: '获取成功' })
  @ApiResponse({ status: 404, description: '订单不存在' })
  async findOne(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const order = await this.ordersService.findOne(id, userId);
    return { data: order };
  }

  /**
   * 取消订单
   * PATCH /orders/:id/cancel
   */
  @Patch(':id/cancel')
  @ApiOperation({ summary: '取消订单', description: '取消未支付的订单' })
  @ApiResponse({ status: 200, description: '取消成功' })
  @ApiResponse({ status: 400, description: '订单状态不允许取消' })
  @ApiResponse({ status: 404, description: '订单不存在' })
  async cancel(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const order = await this.ordersService.cancel(id, userId);
    return { data: order };
  }

  /**
   * 模拟支付回调（仅用于开发测试）
   * POST /orders/:id/pay
   */
  @Post(':id/pay')
  @ApiOperation({
    summary: '模拟支付（测试用）',
    description: '仅用于开发测试的模拟支付接口',
  })
  @ApiResponse({ status: 200, description: '支付成功' })
  @ApiResponse({ status: 400, description: '订单状态不允许支付' })
  @ApiResponse({ status: 404, description: '订单不存在' })
  async pay(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    // 生成模拟交易号
    const transactionNo = `WX${Date.now()}${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
    const order = await this.ordersService.pay(id, userId, transactionNo);
    return { data: order };
  }
}
