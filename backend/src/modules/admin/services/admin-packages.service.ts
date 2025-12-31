import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PointsPackage } from '../../payment/entities/points-package.entity';
import {
  QueryPackagesDto,
  CreatePackageDto,
  UpdatePackageDto,
} from '../dto/admin-package.dto';
import { PaginatedResponse } from '../interfaces/paginated-response.interface';

/**
 * 管理员套餐管理服务
 */
@Injectable()
export class AdminPackagesService {
  private readonly logger = new Logger(AdminPackagesService.name);

  constructor(
    @InjectRepository(PointsPackage)
    private readonly packageRepo: Repository<PointsPackage>,
  ) {}

  /**
   * 获取套餐列表
   */
  async findAll(
    query: QueryPackagesDto,
  ): Promise<PaginatedResponse<PointsPackage>> {
    const { page = 1, limit = 20, isActive } = query;

    const queryBuilder = this.packageRepo.createQueryBuilder('package');

    // 筛选条件
    if (isActive !== undefined) {
      queryBuilder.andWhere('package.isActive = :isActive', { isActive });
    }

    // 排序：按 sortOrder 降序，然后按创建时间降序
    queryBuilder.orderBy('package.sortOrder', 'DESC');
    queryBuilder.addOrderBy('package.createdAt', 'DESC');

    // 分页
    queryBuilder.skip((page - 1) * limit);
    queryBuilder.take(limit);

    const [data, total] = await queryBuilder.getManyAndCount();

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * 获取套餐统计信息
   */
  async getStats(): Promise<{
    total: number;
    active: number;
    inactive: number;
  }> {
    const total = await this.packageRepo.count();
    const active = await this.packageRepo.count({
      where: { isActive: true },
    });
    const inactive = total - active;

    return {
      total,
      active,
      inactive,
    };
  }

  /**
   * 获取单个套餐
   */
  async findOne(id: string): Promise<PointsPackage> {
    const pkg = await this.packageRepo.findOne({ where: { id } });

    if (!pkg) {
      throw new NotFoundException('套餐不存在');
    }

    return pkg;
  }

  /**
   * 创建套餐
   */
  async create(dto: CreatePackageDto): Promise<PointsPackage> {
    this.logger.log(`创建套餐: ${dto.name}, 价格: ¥${dto.price}`);

    // 计算总积分
    const totalPoints = dto.basePoints + (dto.bonusPoints || 0);

    const pkg = this.packageRepo.create({
      ...dto,
      totalPoints,
      bonusPoints: dto.bonusPoints || 0,
      firstChargeDouble: dto.firstChargeDouble || false,
      isRecommended: dto.isRecommended || false,
      isHot: dto.isHot || false,
      sortOrder: dto.sortOrder || 0,
      isActive: dto.isActive !== undefined ? dto.isActive : true,
    });

    const saved = await this.packageRepo.save(pkg);
    this.logger.log(`套餐创建成功: ${saved.id}`);

    return saved;
  }

  /**
   * 更新套餐
   */
  async update(id: string, dto: UpdatePackageDto): Promise<PointsPackage> {
    this.logger.log(`更新套餐: ${id}`);

    const pkg = await this.packageRepo.findOne({ where: { id } });

    if (!pkg) {
      throw new NotFoundException('套餐不存在');
    }

    // 如果更新了基础积分或赠送积分，重新计算总积分
    if (dto.basePoints !== undefined || dto.bonusPoints !== undefined) {
      const basePoints = dto.basePoints ?? pkg.basePoints;
      const bonusPoints = dto.bonusPoints ?? pkg.bonusPoints;
      dto['totalPoints'] = basePoints + bonusPoints;
    }

    Object.assign(pkg, dto);

    const saved = await this.packageRepo.save(pkg);
    this.logger.log(`套餐更新成功: ${saved.id}`);

    return saved;
  }

  /**
   * 删除套餐（软删除）
   * 注意：使用软删除以保留历史订单中的套餐快照数据
   */
  async remove(id: string): Promise<void> {
    this.logger.log(`删除套餐: ${id}`);

    const pkg = await this.packageRepo.findOne({ where: { id } });

    if (!pkg) {
      throw new NotFoundException('套餐不存在');
    }

    await this.packageRepo.softRemove(pkg);
    this.logger.log(`套餐删除成功: ${id}`);
  }

  /**
   * 切换套餐启用状态
   */
  async toggleActive(id: string): Promise<PointsPackage> {
    this.logger.log(`切换套餐启用状态: ${id}`);

    const pkg = await this.packageRepo.findOne({ where: { id } });

    if (!pkg) {
      throw new NotFoundException('套餐不存在');
    }

    pkg.isActive = !pkg.isActive;
    const saved = await this.packageRepo.save(pkg);
    this.logger.log(`套餐状态已切换为: ${saved.isActive ? '启用' : '禁用'}`);

    return saved;
  }
}
