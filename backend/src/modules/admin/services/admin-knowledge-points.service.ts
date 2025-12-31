import {
  Injectable,
  ConflictException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
import { KnowledgePoint } from '../../questions/entities/knowledge-point.entity';
import { Subject } from '../../questions/entities/subject.entity';
import {
  CreateKnowledgePointDto,
  UpdateKnowledgePointDto,
  QueryKnowledgePointsDto,
  MoveKnowledgePointDto,
} from '../dto/admin-knowledge-point.dto';

/**
 * 知识点树形节点（包含子节点）
 */
export interface KnowledgePointTreeNode {
  id: string;
  subjectId: string;
  parentId: string | null;
  name: string;
  description: string | null;
  sortOrder: number;
  level: number;
  path: string | null;
  questionCount: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  children: KnowledgePointTreeNode[];
}

/**
 * 管理员知识点服务
 * 提供知识点的 CRUD 和树形结构操作
 */
@Injectable()
export class AdminKnowledgePointsService {
  constructor(
    @InjectRepository(KnowledgePoint)
    private readonly kpRepo: Repository<KnowledgePoint>,
    @InjectRepository(Subject)
    private readonly subjectRepo: Repository<Subject>,
  ) {}

  /**
   * 获取知识点列表（可按条件筛选）
   */
  async findAll(query: QueryKnowledgePointsDto): Promise<KnowledgePoint[]> {
    const { subjectId, parentId, rootOnly, isActive, search } = query;

    const queryBuilder = this.kpRepo.createQueryBuilder('kp');

    if (subjectId) {
      queryBuilder.andWhere('kp.subjectId = :subjectId', { subjectId });
    }

    if (rootOnly) {
      queryBuilder.andWhere('kp.parentId IS NULL');
    } else if (parentId) {
      queryBuilder.andWhere('kp.parentId = :parentId', { parentId });
    }

    if (isActive !== undefined) {
      queryBuilder.andWhere('kp.isActive = :isActive', { isActive });
    }

    if (search) {
      queryBuilder.andWhere(
        '(kp.name LIKE :search OR kp.description LIKE :search)',
        { search: `%${search}%` },
      );
    }

    queryBuilder.orderBy('kp.sortOrder', 'ASC').addOrderBy('kp.name', 'ASC');

    return queryBuilder.getMany();
  }

  /**
   * 获取知识点树形结构
   */
  async getTree(subjectId: string): Promise<KnowledgePointTreeNode[]> {
    // 验证科目存在
    const subject = await this.subjectRepo.findOne({
      where: { id: subjectId },
    });
    if (!subject) {
      throw new NotFoundException('科目不存在');
    }

    // 获取该科目下所有知识点
    const allPoints = await this.kpRepo.find({
      where: { subjectId },
      order: { sortOrder: 'ASC', name: 'ASC' },
    });

    // 构建树形结构
    return this.buildTree(allPoints);
  }

  /**
   * 构建树形结构
   */
  private buildTree(points: KnowledgePoint[]): KnowledgePointTreeNode[] {
    const map = new Map<string, KnowledgePointTreeNode>();
    const roots: KnowledgePointTreeNode[] = [];

    // 第一遍：创建所有节点的映射
    for (const point of points) {
      map.set(point.id, this.toTreeNode(point, []));
    }

    // 第二遍：构建父子关系
    for (const point of points) {
      const node = map.get(point.id)!;
      if (point.parentId && map.has(point.parentId)) {
        map.get(point.parentId)!.children.push(node);
      } else {
        roots.push(node);
      }
    }

    return roots;
  }

  /**
   * 获取单个知识点
   */
  async findOne(id: string): Promise<KnowledgePoint> {
    const kp = await this.kpRepo.findOne({
      where: { id },
      relations: ['subject', 'parent'],
    });
    if (!kp) {
      throw new NotFoundException('知识点不存在');
    }
    return kp;
  }

  /**
   * 获取知识点及其子节点
   */
  async findOneWithChildren(id: string): Promise<KnowledgePointTreeNode> {
    const kp = await this.findOne(id);
    const children = await this.kpRepo.find({
      where: { parentId: id },
      order: { sortOrder: 'ASC', name: 'ASC' },
    });

    return this.toTreeNode(
      kp,
      children.map((child) => this.toTreeNode(child, [])),
    );
  }

  /**
   * 将实体转换为树节点
   */
  private toTreeNode(
    kp: KnowledgePoint,
    children: KnowledgePointTreeNode[] = [],
  ): KnowledgePointTreeNode {
    return {
      id: kp.id,
      subjectId: kp.subjectId,
      parentId: kp.parentId,
      name: kp.name,
      description: kp.description,
      sortOrder: kp.sortOrder,
      level: kp.level,
      path: kp.path,
      questionCount: kp.questionCount,
      isActive: kp.isActive,
      createdAt: kp.createdAt,
      updatedAt: kp.updatedAt,
      children,
    };
  }

  /**
   * 创建知识点
   */
  async create(dto: CreateKnowledgePointDto): Promise<KnowledgePoint> {
    // 验证科目存在
    const subject = await this.subjectRepo.findOne({
      where: { id: dto.subjectId },
    });
    if (!subject) {
      throw new NotFoundException('科目不存在');
    }

    // 验证父知识点存在（如果指定）
    let parent: KnowledgePoint | null = null;
    let level = 1;
    let path = '';

    if (dto.parentId) {
      parent = await this.kpRepo.findOne({ where: { id: dto.parentId } });
      if (!parent) {
        throw new NotFoundException('父知识点不存在');
      }
      if (parent.subjectId !== dto.subjectId) {
        throw new BadRequestException('父知识点必须属于同一科目');
      }
      level = parent.level + 1;
      path = parent.path ? `${parent.path}/${parent.id}` : parent.id;
    }

    // 检查同级下名称是否重复
    const existing = await this.kpRepo.findOne({
      where: {
        subjectId: dto.subjectId,
        parentId: dto.parentId || IsNull(),
        name: dto.name,
      },
    });
    if (existing) {
      throw new ConflictException('同级下已存在相同名称的知识点');
    }

    const kp = this.kpRepo.create({
      subjectId: dto.subjectId,
      parentId: dto.parentId || null,
      name: dto.name,
      description: dto.description || null,
      sortOrder: dto.sortOrder ?? 0,
      level,
      path: path || null,
    });

    return this.kpRepo.save(kp);
  }

  /**
   * 更新知识点
   */
  async update(
    id: string,
    dto: UpdateKnowledgePointDto,
  ): Promise<KnowledgePoint> {
    const kp = await this.findOne(id);

    // 检查名称冲突
    if (dto.name && dto.name !== kp.name) {
      const existing = await this.kpRepo.findOne({
        where: {
          subjectId: kp.subjectId,
          parentId: kp.parentId || IsNull(),
          name: dto.name,
        },
      });
      if (existing && existing.id !== id) {
        throw new ConflictException('同级下已存在相同名称的知识点');
      }
    }

    Object.assign(kp, dto);
    return this.kpRepo.save(kp);
  }

  /**
   * 移动知识点
   */
  async move(id: string, dto: MoveKnowledgePointDto): Promise<KnowledgePoint> {
    const kp = await this.findOne(id);

    // 验证新父节点
    let newParent: KnowledgePoint | null = null;
    let newLevel = 1;
    let newPath = '';

    if (dto.newParentId) {
      // 不能移动到自己或子节点下
      if (dto.newParentId === id) {
        throw new BadRequestException('不能将知识点移动到自身');
      }

      newParent = await this.kpRepo.findOne({ where: { id: dto.newParentId } });
      if (!newParent) {
        throw new NotFoundException('目标父知识点不存在');
      }
      if (newParent.subjectId !== kp.subjectId) {
        throw new BadRequestException('不能移动到其他科目');
      }

      // 检查是否移动到子节点下（循环检测）
      if (newParent.path?.includes(id)) {
        throw new BadRequestException('不能将知识点移动到其子节点下');
      }

      newLevel = newParent.level + 1;
      newPath = newParent.path
        ? `${newParent.path}/${newParent.id}`
        : newParent.id;
    }

    // 检查同级名称冲突
    const existing = await this.kpRepo.findOne({
      where: {
        subjectId: kp.subjectId,
        parentId: dto.newParentId || IsNull(),
        name: kp.name,
      },
    });
    if (existing && existing.id !== id) {
      throw new ConflictException('目标位置已存在相同名称的知识点');
    }

    // 更新当前节点
    kp.parentId = dto.newParentId || null;
    kp.level = newLevel;
    kp.path = newPath || null;
    if (dto.sortOrder !== undefined) {
      kp.sortOrder = dto.sortOrder;
    }

    await this.kpRepo.save(kp);

    // 递归更新子节点的 level 和 path
    await this.updateChildrenLevelAndPath(
      id,
      newLevel,
      newPath ? `${newPath}/${id}` : id,
    );

    return this.findOne(id);
  }

  /**
   * 递归更新子节点的层级和路径
   */
  private async updateChildrenLevelAndPath(
    parentId: string,
    parentLevel: number,
    parentPath: string,
  ): Promise<void> {
    const children = await this.kpRepo.find({ where: { parentId } });
    for (const child of children) {
      child.level = parentLevel + 1;
      child.path = parentPath;
      await this.kpRepo.save(child);
      await this.updateChildrenLevelAndPath(
        child.id,
        child.level,
        `${parentPath}/${child.id}`,
      );
    }
  }

  /**
   * 删除知识点
   */
  async remove(id: string): Promise<void> {
    const kp = await this.findOne(id);

    // 检查是否有子知识点
    const childCount = await this.kpRepo.count({ where: { parentId: id } });
    if (childCount > 0) {
      throw new ConflictException(
        `该知识点下有 ${childCount} 个子知识点，请先删除子知识点`,
      );
    }

    // 检查是否有关联的题目
    if (kp.questionCount > 0) {
      throw new ConflictException(
        `该知识点关联了 ${kp.questionCount} 道题目，请先解除关联`,
      );
    }

    await this.kpRepo.remove(kp);
  }

  /**
   * 批量创建知识点（用于初始化）
   */
  async bulkCreate(
    subjectId: string,
    items: Array<{ name: string; children?: Array<{ name: string }> }>,
  ): Promise<KnowledgePoint[]> {
    const result: KnowledgePoint[] = [];

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const parent = await this.create({
        subjectId,
        name: item.name,
        sortOrder: i,
      });
      result.push(parent);

      if (item.children) {
        for (let j = 0; j < item.children.length; j++) {
          const child = await this.create({
            subjectId,
            parentId: parent.id,
            name: item.children[j].name,
            sortOrder: j,
          });
          result.push(child);
        }
      }
    }

    return result;
  }
}
