import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, DataSource } from 'typeorm';
import {
  Agreement,
  AgreementCode,
  UserAgreementSignature,
  SignatureType,
} from './entities';
import {
  CreateAgreementDto,
  UpdateAgreementDto,
  SignAgreementDto,
} from './dto';

/**
 * 协议签署状态详情
 */
export interface SignatureStatusDetail {
  code: AgreementCode;
  signed: boolean;
  signedVersion: string | null;
  latestVersion: string;
}

/**
 * 协议服务
 * 处理协议管理和签署相关业务逻辑
 */
@Injectable()
export class AgreementsService {
  constructor(
    @InjectRepository(Agreement)
    private readonly agreementRepo: Repository<Agreement>,
    @InjectRepository(UserAgreementSignature)
    private readonly signatureRepo: Repository<UserAgreementSignature>,
    private readonly dataSource: DataSource,
  ) {}

  // ==================== 用户端方法 ====================

  /**
   * 获取指定协议代码的当前生效版本
   */
  async getActiveAgreements(codes: AgreementCode[]): Promise<Agreement[]> {
    return this.agreementRepo.find({
      where: {
        code: In(codes),
        isActive: true,
      },
    });
  }

  /**
   * 签署协议（付费场景使用）
   * 注册场景应使用 signForRegistration 方法
   */
  async signAgreements(
    userId: string,
    dto: SignAgreementDto,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<number> {
    // 验证协议存在且生效
    const agreements = await this.agreementRepo.find({
      where: {
        id: In(dto.agreementIds),
        isActive: true,
      },
    });

    if (agreements.length !== dto.agreementIds.length) {
      throw new BadRequestException('部分协议不存在或已失效');
    }

    // 创建签署记录
    const signatures = agreements.map((agreement) => {
      const signature = new UserAgreementSignature();
      signature.userId = userId;
      signature.agreementId = agreement.id;
      signature.signatureType = dto.signatureType;
      signature.relatedOrderId = dto.relatedOrderId || null;
      signature.ipAddress = ipAddress || null;
      signature.userAgent = userAgent || null;
      return signature;
    });

    await this.signatureRepo.save(signatures);
    return signatures.length;
  }

  /**
   * 注册时签署协议（事务内调用）
   * 供 AuthService 在注册事务中使用
   */
  async signForRegistration(
    userId: string,
    agreementIds: string[],
    ipAddress?: string,
    userAgent?: string,
    queryRunner?: import('typeorm').QueryRunner,
  ): Promise<void> {
    // 验证协议存在且生效
    const agreements = await this.agreementRepo.find({
      where: {
        id: In(agreementIds),
        isActive: true,
      },
    });

    if (agreements.length !== agreementIds.length) {
      throw new BadRequestException('部分协议不存在或已失效');
    }

    // 验证必须包含注册必签协议
    const requiredCodes = [
      AgreementCode.USER_SERVICE,
      AgreementCode.PRIVACY_POLICY,
    ];
    const signedCodes = agreements.map((a) => a.code);
    const missingCodes = requiredCodes.filter((c) => !signedCodes.includes(c));

    if (missingCodes.length > 0) {
      throw new BadRequestException(`缺少必签协议: ${missingCodes.join(', ')}`);
    }

    // 创建签署记录
    const signatures = agreements.map((agreement) => {
      const signature = new UserAgreementSignature();
      signature.userId = userId;
      signature.agreementId = agreement.id;
      signature.signatureType = SignatureType.REGISTRATION;
      signature.ipAddress = ipAddress || null;
      signature.userAgent = userAgent || null;
      return signature;
    });

    // 支持事务
    if (queryRunner) {
      await queryRunner.manager.save(UserAgreementSignature, signatures);
    } else {
      await this.signatureRepo.save(signatures);
    }
  }

  /**
   * 检查用户是否已签署最新版本协议
   */
  async checkSignatureStatus(
    userId: string,
    codes: AgreementCode[],
    signatureType?: SignatureType,
    orderId?: string,
  ): Promise<{ allSigned: boolean; details: SignatureStatusDetail[] }> {
    // 获取当前生效协议
    const activeAgreements = await this.agreementRepo.find({
      where: {
        code: In(codes),
        isActive: true,
      },
    });

    // 构建查询条件
    const signatureQuery = this.signatureRepo
      .createQueryBuilder('sig')
      .innerJoin('sig.agreement', 'agr')
      .where('sig.userId = :userId', { userId })
      .andWhere('agr.code IN (:...codes)', { codes });

    if (signatureType) {
      signatureQuery.andWhere('sig.signatureType = :signatureType', {
        signatureType,
      });
    }

    if (orderId) {
      signatureQuery.andWhere('sig.relatedOrderId = :orderId', { orderId });
    }

    // 获取用户签署记录（按协议分组取最新）
    const signatures = await signatureQuery
      .select(['sig.agreementId', 'agr.code', 'agr.version'])
      .orderBy('sig.signedAt', 'DESC')
      .getRawMany<{ agr_code: string; agr_version: string }>();

    // 构建已签署协议映射 (code -> version)
    const signedMap = new Map<string, string>();
    for (const sig of signatures) {
      if (!signedMap.has(sig.agr_code)) {
        signedMap.set(sig.agr_code, sig.agr_version);
      }
    }

    // 检查每个协议的签署状态
    const details: SignatureStatusDetail[] = [];
    let allSigned = true;

    for (const agreement of activeAgreements) {
      const signedVersion = signedMap.get(agreement.code) || null;
      const signed = signedVersion === agreement.version;

      if (!signed && agreement.isRequired) {
        allSigned = false;
      }

      details.push({
        code: agreement.code,
        signed,
        signedVersion,
        latestVersion: agreement.version,
      });
    }

    return { allSigned, details };
  }

  /**
   * 获取用户需要重新签署的协议
   * 用于登录时检查协议更新
   */
  async getRequiredAgreements(userId: string): Promise<AgreementCode[]> {
    const codes = [AgreementCode.USER_SERVICE, AgreementCode.PRIVACY_POLICY];
    const { allSigned, details } = await this.checkSignatureStatus(
      userId,
      codes,
      SignatureType.REGISTRATION,
    );

    if (allSigned) {
      return [];
    }

    return details.filter((d) => !d.signed).map((d) => d.code);
  }

  // ==================== 管理端方法 ====================

  /**
   * 获取所有协议列表（含历史版本）
   */
  async findAll(): Promise<Agreement[]> {
    return this.agreementRepo.find({
      order: {
        code: 'ASC',
        createdAt: 'DESC',
      },
    });
  }

  /**
   * 获取协议详情
   */
  async findOne(id: string): Promise<Agreement> {
    const agreement = await this.agreementRepo.findOne({ where: { id } });
    if (!agreement) {
      throw new NotFoundException('协议不存在');
    }
    return agreement;
  }

  /**
   * 创建新协议
   */
  async create(dto: CreateAgreementDto): Promise<Agreement> {
    // 检查同一代码+版本是否已存在
    const existing = await this.agreementRepo.findOne({
      where: {
        code: dto.code,
        version: dto.version,
      },
    });

    if (existing) {
      throw new ConflictException('该协议版本已存在');
    }

    const agreement = this.agreementRepo.create({
      ...dto,
      isActive: false, // 新建协议默认为草稿
    });

    return this.agreementRepo.save(agreement);
  }

  /**
   * 更新协议（仅草稿状态可更新）
   */
  async update(id: string, dto: UpdateAgreementDto): Promise<Agreement> {
    const agreement = await this.findOne(id);

    if (agreement.isActive) {
      throw new BadRequestException('已发布的协议不可修改，请创建新版本');
    }

    Object.assign(agreement, dto);
    return this.agreementRepo.save(agreement);
  }

  /**
   * 发布协议（设为当前生效版本）
   */
  async publish(id: string): Promise<Agreement> {
    const agreement = await this.findOne(id);

    if (agreement.isActive) {
      throw new BadRequestException('协议已发布');
    }

    // 使用事务：先将同代码的其他版本设为非生效，再发布当前版本
    await this.dataSource.transaction(async (manager) => {
      // 将同代码的其他版本设为非生效
      await manager.update(
        Agreement,
        { code: agreement.code, isActive: true },
        { isActive: false },
      );

      // 发布当前版本
      agreement.isActive = true;
      agreement.publishedAt = new Date();
      await manager.save(agreement);
    });

    return this.findOne(id);
  }

  /**
   * 删除协议（仅草稿状态可删除）
   */
  async remove(id: string): Promise<void> {
    const agreement = await this.findOne(id);

    if (agreement.isActive) {
      throw new BadRequestException('已发布的协议不可删除');
    }

    await this.agreementRepo.softDelete(id);
  }
}
