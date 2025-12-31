import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Agreement, AgreementCode } from '../entities';
import { IdGenerator } from '../../../shared/utils';

/**
 * 协议数据种子服务
 * 在应用启动时自动检查并插入必要的协议数据
 */
@Injectable()
export class AgreementSeederService implements OnModuleInit {
  private readonly logger = new Logger(AgreementSeederService.name);

  constructor(
    @InjectRepository(Agreement)
    private readonly agreementRepository: Repository<Agreement>,
  ) {}

  async onModuleInit() {
    await this.seedAgreements();
  }

  /**
   * 种子协议数据（如果不存在）
   */
  private async seedAgreements() {
    this.logger.log('检查协议数据...');

    const agreementsData = [
      {
        code: AgreementCode.USER_SERVICE,
        title: '用户服务协议',
        content: this.getUserServiceContent(),
        version: '1.0.0',
        isRequired: true,
        isActive: true,
        publishedAt: new Date(),
      },
      {
        code: AgreementCode.PRIVACY_POLICY,
        title: '隐私政策',
        content: this.getPrivacyPolicyContent(),
        version: '1.0.0',
        isRequired: true,
        isActive: true,
        publishedAt: new Date(),
      },
    ];

    let seededCount = 0;

    for (const data of agreementsData) {
      const existing = await this.agreementRepository.findOne({
        where: { code: data.code, isActive: true },
      });

      if (existing) {
        this.logger.debug(`协议已存在: ${data.title}`);
        continue;
      }

      const agreement = this.agreementRepository.create({
        id: IdGenerator.generate(),
        ...data,
      });

      await this.agreementRepository.save(agreement);
      this.logger.log(`✅ 创建协议: ${data.title} v${data.version}`);
      seededCount++;
    }

    if (seededCount > 0) {
      this.logger.log(`协议数据初始化完成，新增 ${seededCount} 条`);
    } else {
      this.logger.log('协议数据已完整，无需初始化');
    }
  }

  private getUserServiceContent(): string {
    return `
<h2>T2 Education 用户服务协议</h2>
<p><strong>版本号：</strong>1.0.0</p>
<p><strong>生效日期：</strong>2024年1月1日</p>

<h3>导言</h3>
<p>欢迎您使用 T2 Education 医学在职考研在线学习平台。在您注册成为本平台用户之前，请您仔细阅读本协议的全部内容。</p>

<h3>第一条 服务内容</h3>
<ul>
  <li><strong>题库答题：</strong>提供医学各科目的在线练习题库</li>
  <li><strong>错题管理：</strong>自动收集用户答错的题目，形成个人错题集</li>
  <li><strong>AI智能评估：</strong>基于用户答题数据，提供个性化学习建议</li>
  <li><strong>学习统计：</strong>记录用户学习轨迹，提供数据统计</li>
</ul>

<h3>第二条 账户管理</h3>
<p>您应妥善保管账户信息和密码，不得将账户转让、出租、借用给他人使用。</p>

<h3>第三条 用户行为规范</h3>
<p>您在使用本平台服务时，应遵守中华人民共和国相关法律法规。</p>

<h3>第四条 知识产权</h3>
<p>本平台的所有内容均受法律保护，未经授权不得用于商业目的。</p>

<hr/>
<p><em>本协议最终解释权归 T2 Education 所有。</em></p>
`.trim();
  }

  private getPrivacyPolicyContent(): string {
    return `
<h2>T2 Education 隐私政策</h2>
<p><strong>版本号：</strong>1.0.0</p>
<p><strong>生效日期：</strong>2024年1月1日</p>

<h3>引言</h3>
<p>T2 Education 深知个人信息对您的重要性，并会尽全力保护您的个人信息安全可靠。</p>

<h3>第一条 信息收集</h3>
<p>当您注册和登录时，我们需要收集以下信息：</p>
<ul>
  <li><strong>用户名：</strong>用于账户识别</li>
  <li><strong>电子邮箱：</strong>用于账户验证和通知</li>
  <li><strong>密码：</strong>用于账户安全（加密存储）</li>
</ul>

<h3>第二条 信息使用</h3>
<p>我们收集的信息将用于：</p>
<ul>
  <li>提供学习服务</li>
  <li>改进产品体验</li>
  <li>保障账户安全</li>
</ul>

<h3>第三条 信息保护</h3>
<p>我们采取数据加密、访问控制等措施保护您的个人信息安全。</p>

<h3>第四条 您的权利</h3>
<p>您有权查阅、更正、删除您的个人信息，以及注销账户。</p>

<hr/>
<p><em>感谢您信任并使用 T2 Education！</em></p>
`.trim();
  }
}
