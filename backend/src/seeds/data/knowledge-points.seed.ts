/**
 * 知识点种子数据
 * 为每个科目创建层级知识点树
 */
import { Repository } from 'typeorm';
import { KnowledgePoint } from '../../modules/questions/entities/knowledge-point.entity';
import { Subject } from '../../modules/questions/entities/subject.entity';
import { IdGenerator } from '../../shared/utils';

// 知识点树结构定义
interface KnowledgePointNode {
  name: string;
  description?: string;
  children?: KnowledgePointNode[];
}

// 各科目知识点数据
export const knowledgePointsData: Record<string, KnowledgePointNode[]> = {
  内科学: [
    {
      name: '呼吸系统疾病',
      description: '呼吸系统常见疾病的诊断与治疗',
      children: [
        { name: '慢性阻塞性肺疾病', description: 'COPD的诊断标准、分期与治疗' },
        { name: '支气管哮喘', description: '哮喘的发病机制、诊断与阶梯治疗' },
        { name: '肺炎', description: '社区获得性肺炎与医院获得性肺炎' },
        { name: '肺癌', description: '肺癌的分型、分期与治疗原则' },
      ],
    },
    {
      name: '循环系统疾病',
      description: '心血管系统常见疾病',
      children: [
        { name: '高血压', description: '原发性高血压的诊断与分级治疗' },
        { name: '冠心病', description: '冠状动脉粥样硬化性心脏病' },
        { name: '心力衰竭', description: '急慢性心力衰竭的诊治' },
        { name: '心律失常', description: '常见心律失常的识别与处理' },
      ],
    },
    {
      name: '消化系统疾病',
      description: '消化系统常见疾病',
      children: [
        { name: '胃食管反流病', description: 'GERD的诊断与治疗' },
        { name: '消化性溃疡', description: '胃十二指肠溃疡的诊治' },
        { name: '肝硬化', description: '肝硬化的病因、诊断与并发症处理' },
        { name: '炎症性肠病', description: '溃疡性结肠炎与克罗恩病' },
      ],
    },
  ],

  外科学: [
    {
      name: '普通外科',
      description: '普通外科常见疾病',
      children: [
        { name: '甲状腺疾病', description: '甲状腺结节、甲状腺癌的诊治' },
        { name: '乳腺疾病', description: '乳腺癌的筛查与治疗' },
        { name: '胃肠道疾病', description: '胃癌、结直肠癌的外科治疗' },
        { name: '肝胆胰疾病', description: '胆石症、胰腺炎、肝癌的诊治' },
      ],
    },
    {
      name: '骨科',
      description: '骨与关节疾病',
      children: [
        { name: '骨折', description: '常见骨折的诊断与治疗原则' },
        { name: '关节疾病', description: '骨关节炎、类风湿关节炎' },
        { name: '脊柱疾病', description: '颈椎病、腰椎间盘突出' },
      ],
    },
    {
      name: '外科基础',
      description: '外科学基础知识',
      children: [
        { name: '无菌术', description: '手术无菌原则与操作' },
        { name: '外科感染', description: '外科感染的诊治' },
        { name: '休克', description: '各类休克的识别与处理' },
        { name: '输血', description: '输血适应证与并发症' },
      ],
    },
  ],

  妇产科学: [
    {
      name: '产科学',
      description: '妊娠与分娩相关知识',
      children: [
        { name: '正常妊娠', description: '妊娠生理与产前检查' },
        { name: '病理妊娠', description: '妊娠期高血压、糖尿病等' },
        { name: '分娩', description: '正常分娩与难产处理' },
        { name: '产后', description: '产褥期与哺乳' },
      ],
    },
    {
      name: '妇科学',
      description: '女性生殖系统疾病',
      children: [
        { name: '妇科炎症', description: '阴道炎、盆腔炎等' },
        { name: '妇科肿瘤', description: '子宫肌瘤、宫颈癌、卵巢肿瘤' },
        { name: '子宫内膜异位症', description: '子宫内膜异位症的诊治' },
        { name: '不孕症', description: '女性不孕的病因与诊治' },
      ],
    },
  ],

  儿科学: [
    {
      name: '新生儿疾病',
      description: '新生儿常见疾病',
      children: [
        { name: '新生儿窒息', description: '新生儿窒息的诊断与复苏' },
        { name: '新生儿黄疸', description: '生理性与病理性黄疸的鉴别' },
        { name: '新生儿肺炎', description: '新生儿肺炎的诊治' },
      ],
    },
    {
      name: '小儿常见病',
      description: '儿童常见疾病',
      children: [
        { name: '小儿腹泻', description: '小儿腹泻的诊治与液体疗法' },
        { name: '小儿肺炎', description: '支气管肺炎的诊治' },
        { name: '营养性疾病', description: '佝偻病、营养不良等' },
      ],
    },
  ],

  诊断学: [
    {
      name: '症状学',
      description: '常见症状的诊断思路',
      children: [
        { name: '发热', description: '发热的病因与鉴别诊断' },
        { name: '胸痛', description: '胸痛的病因与鉴别' },
        { name: '腹痛', description: '急慢性腹痛的诊断思路' },
        { name: '水肿', description: '水肿的分类与鉴别' },
      ],
    },
    {
      name: '体格检查',
      description: '系统体格检查方法',
      children: [
        { name: '一般检查', description: '生命体征、一般状况检查' },
        { name: '心脏检查', description: '心脏视触叩听' },
        { name: '肺部检查', description: '肺部视触叩听' },
        { name: '腹部检查', description: '腹部检查方法' },
      ],
    },
    {
      name: '实验室检查',
      description: '常用实验室检查',
      children: [
        { name: '血常规', description: '血常规各项指标意义' },
        { name: '尿常规', description: '尿常规检查与临床意义' },
        { name: '生化检查', description: '肝肾功能、血糖血脂等' },
      ],
    },
  ],

  生理学: [
    {
      name: '细胞生理',
      description: '细胞的基本功能',
      children: [
        { name: '细胞膜转运', description: '物质跨膜转运方式' },
        { name: '细胞信号转导', description: '信号转导的基本过程' },
        { name: '细胞电活动', description: '静息电位与动作电位' },
      ],
    },
    {
      name: '血液生理',
      description: '血液的组成与功能',
      children: [
        { name: '红细胞', description: '红细胞生成与功能' },
        { name: '白细胞', description: '白细胞分类与功能' },
        { name: '血液凝固', description: '凝血机制与抗凝' },
      ],
    },
    {
      name: '心血管生理',
      description: '心血管系统功能',
      children: [
        { name: '心脏电生理', description: '心肌细胞电活动' },
        { name: '心脏泵血功能', description: '心动周期与心输出量' },
        { name: '血压调节', description: '动脉血压的调节机制' },
      ],
    },
  ],

  病理学: [
    {
      name: '细胞损伤',
      description: '细胞和组织损伤',
      children: [
        { name: '变性', description: '细胞变性的类型与特点' },
        { name: '坏死与凋亡', description: '细胞死亡的方式与区别' },
        { name: '萎缩与肥大', description: '组织适应性变化' },
      ],
    },
    {
      name: '炎症',
      description: '炎症的基本病理变化',
      children: [
        { name: '急性炎症', description: '急性炎症的基本过程' },
        { name: '慢性炎症', description: '慢性炎症的特点' },
        { name: '肉芽肿性炎', description: '肉芽肿形成机制' },
      ],
    },
    {
      name: '肿瘤',
      description: '肿瘤的基本概念',
      children: [
        { name: '肿瘤分类', description: '良恶性肿瘤的区别' },
        { name: '肿瘤转移', description: '肿瘤转移途径与机制' },
        { name: '癌前病变', description: '癌前病变与原位癌' },
      ],
    },
  ],
};

/**
 * 递归创建知识点
 */
async function createKnowledgePointTree(
  repo: Repository<KnowledgePoint>,
  subjectId: string,
  nodes: KnowledgePointNode[],
  parentId: string | null,
  level: number,
  pathPrefix: string,
): Promise<number> {
  let created = 0;

  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    const path = pathPrefix ? `${pathPrefix}/${node.name}` : node.name;

    // 检查是否已存在
    const whereCondition: Record<string, unknown> = {
      subjectId,
      name: node.name,
    };
    if (parentId) {
      whereCondition.parentId = parentId;
    } else {
      whereCondition.parentId = null;
    }
    const existing = await repo.findOne({
      where: whereCondition as Record<string, string | null>,
    });

    let kp: KnowledgePoint;
    if (existing) {
      kp = existing;
    } else {
      // 创建知识点
      kp = repo.create({
        id: IdGenerator.generate(),
        subjectId,
        parentId,
        name: node.name,
        description: node.description || null,
        sortOrder: i + 1,
        level,
        path,
        questionCount: 0,
        isActive: true,
      });
      await repo.save(kp);
      created++;
    }

    // 递归创建子知识点
    if (node.children && node.children.length > 0) {
      created += await createKnowledgePointTree(
        repo,
        subjectId,
        node.children,
        kp.id,
        level + 1,
        path,
      );
    }
  }

  return created;
}

/**
 * 执行知识点种子数据填充
 * @param repo KnowledgePoint 仓库
 * @param subjectMap 科目 Map
 */
export async function seedKnowledgePoints(
  repo: Repository<KnowledgePoint>,
  subjectMap: Map<string, Subject>,
): Promise<void> {
  console.log('\n🌳 开始填充知识点数据...');

  let totalCreated = 0;

  for (const [subjectName, nodes] of Object.entries(knowledgePointsData)) {
    const subject = subjectMap.get(subjectName);
    if (!subject) {
      console.log(`   ⚠️  科目不存在，跳过: ${subjectName}`);
      continue;
    }

    const created = await createKnowledgePointTree(
      repo,
      subject.id,
      nodes,
      null,
      1,
      '',
    );

    console.log(`   ✅ ${subjectName}: 创建 ${created} 个知识点`);
    totalCreated += created;
  }

  console.log(`🌳 知识点数据填充完成: 共创建 ${totalCreated} 个知识点`);
}
