/**
 * 示例题目种子数据
 * 仅用于开发环境测试
 */
import { Repository } from 'typeorm';
import {
  Question,
  QuestionType,
  QuestionDifficulty,
} from '../../modules/questions/entities/question.entity';
import { Subject } from '../../modules/questions/entities/subject.entity';
import { IdGenerator } from '../../shared/utils';

// 题目数据结构
interface QuestionData {
  content: string;
  options: Record<string, string>;
  answer: string[];
  explanation: string;
  type: QuestionType;
  difficulty: QuestionDifficulty;
}

// 各科目示例题目
export const questionsData: Record<string, QuestionData[]> = {
  内科学: [
    {
      content: '慢性阻塞性肺疾病（COPD）的主要特征是：',
      options: {
        A: '完全可逆的气流受限',
        B: '持续存在的气流受限',
        C: '仅发生于吸烟者',
        D: '以限制性通气功能障碍为主',
      },
      answer: ['B'],
      explanation:
        'COPD的主要特征是持续存在的气流受限，通常呈进行性发展。气流受限不完全可逆是COPD区别于支气管哮喘的重要特点。',
      type: QuestionType.SINGLE_CHOICE,
      difficulty: QuestionDifficulty.MEDIUM,
    },
    {
      content: '下列哪项是高血压急症的处理原则？',
      options: {
        A: '立即将血压降至正常水平',
        B: '1小时内血压下降不超过25%',
        C: '首选口服降压药',
        D: '降压速度越快越好',
      },
      answer: ['B'],
      explanation:
        '高血压急症应在1小时内将平均动脉压降低不超过25%，避免过快降压导致器官灌注不足。应使用静脉给药，而非口服药物。',
      type: QuestionType.SINGLE_CHOICE,
      difficulty: QuestionDifficulty.HARD,
    },
    {
      content: '急性心肌梗死心电图最具特征性的改变是：',
      options: {
        A: 'ST段压低',
        B: 'T波倒置',
        C: '病理性Q波',
        D: 'ST段弓背向上抬高',
      },
      answer: ['C'],
      explanation:
        '病理性Q波是急性心肌梗死最具特征性的心电图改变，反映心肌坏死。ST段抬高和T波改变虽然也常见，但可见于多种心脏疾病。',
      type: QuestionType.SINGLE_CHOICE,
      difficulty: QuestionDifficulty.MEDIUM,
    },
    {
      content: '肝硬化腹水患者利尿治疗的首选药物是：',
      options: {
        A: '呋塞米',
        B: '螺内酯',
        C: '氢氯噻嗪',
        D: '甘露醇',
      },
      answer: ['B'],
      explanation:
        '肝硬化腹水患者首选螺内酯（安体舒通），因为肝硬化时存在继发性醛固酮增多症，螺内酯可对抗醛固酮作用。效果不佳时可联合呋塞米。',
      type: QuestionType.SINGLE_CHOICE,
      difficulty: QuestionDifficulty.MEDIUM,
    },
    {
      content: '糖尿病酮症酸中毒的诱因包括：',
      options: {
        A: '感染',
        B: '中断胰岛素治疗',
        C: '手术创伤',
        D: '以上都是',
      },
      answer: ['D'],
      explanation:
        '糖尿病酮症酸中毒的常见诱因包括：感染（最常见）、中断或减少胰岛素用量、手术创伤、妊娠、分娩等应激状态。',
      type: QuestionType.SINGLE_CHOICE,
      difficulty: QuestionDifficulty.EASY,
    },
  ],

  外科学: [
    {
      content: '急性阑尾炎最常见的早期症状是：',
      options: {
        A: '右下腹痛',
        B: '转移性右下腹痛',
        C: '脐周痛',
        D: '上腹痛',
      },
      answer: ['B'],
      explanation:
        '急性阑尾炎典型的症状是转移性右下腹痛，即先出现脐周或上腹痛，数小时后转移并固定于右下腹。这是由于炎症从内脏痛转变为躯体痛的过程。',
      type: QuestionType.SINGLE_CHOICE,
      difficulty: QuestionDifficulty.EASY,
    },
    {
      content: '腹股沟斜疝与直疝的主要鉴别点是：',
      options: {
        A: '疝囊颈与腹壁下动脉的关系',
        B: '疝块大小',
        C: '患者年龄',
        D: '是否可还纳',
      },
      answer: ['A'],
      explanation:
        '斜疝疝囊颈位于腹壁下动脉外侧，经内环突出；直疝疝囊颈位于腹壁下动脉内侧，从直疝三角突出。这是最可靠的鉴别点。',
      type: QuestionType.SINGLE_CHOICE,
      difficulty: QuestionDifficulty.MEDIUM,
    },
    {
      content: '下列哪些是甲状腺癌的手术适应证？',
      options: {
        A: '甲状腺乳头状癌',
        B: '甲状腺滤泡状癌',
        C: '甲状腺髓样癌',
        D: '甲状腺未分化癌（局限期）',
      },
      answer: ['A', 'B', 'C', 'D'],
      explanation:
        '甲状腺癌的主要治疗方式是手术切除。乳头状癌和滤泡状癌预后较好，髓样癌需完整切除，未分化癌在局限期也应争取手术机会。',
      type: QuestionType.MULTIPLE_CHOICE,
      difficulty: QuestionDifficulty.HARD,
    },
    {
      content: '失血性休克的早期表现是：',
      options: {
        A: '血压下降',
        B: '脉搏加快',
        C: '尿量减少',
        D: '皮肤苍白',
      },
      answer: ['B'],
      explanation:
        '失血性休克早期，机体通过代偿机制维持血压，表现为脉搏加快、四肢湿冷。血压下降是失代偿期的表现，此时已失血超过20%。',
      type: QuestionType.SINGLE_CHOICE,
      difficulty: QuestionDifficulty.MEDIUM,
    },
  ],

  妇产科学: [
    {
      content: '正常妊娠子宫增大，在妊娠几周时达到脐平？',
      options: {
        A: '16周',
        B: '20周',
        C: '24周',
        D: '28周',
      },
      answer: ['C'],
      explanation:
        '正常妊娠时，子宫增大规律：12周耻骨联合上2-3横指，16周脐与耻骨联合中点，20周脐下1横指，24周脐平，36周剑突下2横指。',
      type: QuestionType.SINGLE_CHOICE,
      difficulty: QuestionDifficulty.EASY,
    },
    {
      content: '妊娠期高血压疾病终止妊娠的指征包括：',
      options: {
        A: '妊娠期高血压经治疗无效',
        B: '子痫前期保守治疗无效',
        C: '子痫控制后',
        D: '以上都是',
      },
      answer: ['D'],
      explanation:
        '终止妊娠是妊娠期高血压疾病的根本治疗措施。子痫前期、子痫以及药物治疗无效的妊娠期高血压都应考虑及时终止妊娠。',
      type: QuestionType.SINGLE_CHOICE,
      difficulty: QuestionDifficulty.MEDIUM,
    },
    {
      content: '产后出血最常见的原因是：',
      options: {
        A: '胎盘因素',
        B: '子宫收缩乏力',
        C: '软产道损伤',
        D: '凝血功能障碍',
      },
      answer: ['B'],
      explanation:
        '子宫收缩乏力是产后出血最常见的原因，约占70%-80%。其次为胎盘因素（包括胎盘滞留、胎盘粘连植入等）、软产道损伤和凝血功能障碍。',
      type: QuestionType.SINGLE_CHOICE,
      difficulty: QuestionDifficulty.EASY,
    },
  ],

  儿科学: [
    {
      content: '新生儿生理性黄疸的特点是：',
      options: {
        A: '生后24小时内出现',
        B: '生后2-3天出现，4-5天达高峰',
        C: '血清胆红素>12.9mg/dl',
        D: '黄疸持续时间超过2周',
      },
      answer: ['B'],
      explanation:
        '生理性黄疸的特点：生后2-3天出现，4-5天达高峰，足月儿2周内消退；血清胆红素不超过12.9mg/dl。24小时内出现或持续时间过长则为病理性黄疸。',
      type: QuestionType.SINGLE_CHOICE,
      difficulty: QuestionDifficulty.MEDIUM,
    },
    {
      content: '小儿腹泻补液治疗的原则是：',
      options: {
        A: '先快后慢',
        B: '先盐后糖',
        C: '见尿补钾',
        D: '以上都对',
      },
      answer: ['D'],
      explanation:
        '小儿腹泻液体疗法三原则：先快后慢（开始补液速度较快，后期减慢）、先盐后糖（先纠正脱水电解质紊乱）、见尿补钾（确保肾功能后再补钾）。',
      type: QuestionType.SINGLE_CHOICE,
      difficulty: QuestionDifficulty.EASY,
    },
  ],

  诊断学: [
    {
      content: '心脏听诊时，二尖瓣区杂音最可能是：',
      options: {
        A: '主动脉瓣狭窄',
        B: '二尖瓣狭窄或关闭不全',
        C: '肺动脉瓣狭窄',
        D: '三尖瓣病变',
      },
      answer: ['B'],
      explanation:
        '心脏听诊时，各瓣膜区听到的杂音通常反映该瓣膜的病变。二尖瓣区（心尖部）听到的杂音最常见于二尖瓣狭窄或关闭不全。',
      type: QuestionType.SINGLE_CHOICE,
      difficulty: QuestionDifficulty.EASY,
    },
    {
      content: '下列哪项是肝功能损害的敏感指标？',
      options: {
        A: '白蛋白',
        B: '丙氨酸氨基转移酶（ALT）',
        C: '胆红素',
        D: '凝血酶原时间',
      },
      answer: ['B'],
      explanation:
        'ALT主要存在于肝细胞中，肝细胞损伤时即大量释放入血，是肝功能损害最敏感的指标。白蛋白和凝血因子反映肝脏合成功能，敏感性较低。',
      type: QuestionType.SINGLE_CHOICE,
      difficulty: QuestionDifficulty.MEDIUM,
    },
    {
      content: '血常规检查中，下列哪些情况可出现白细胞升高？',
      options: {
        A: '细菌感染',
        B: '急性失血',
        C: '应激状态',
        D: '白血病',
      },
      answer: ['A', 'B', 'C', 'D'],
      explanation:
        '白细胞升高见于：感染（尤其是细菌感染）、急性失血、应激状态（手术、创伤）、白血病等血液系统疾病、组织损伤等多种情况。',
      type: QuestionType.MULTIPLE_CHOICE,
      difficulty: QuestionDifficulty.MEDIUM,
    },
  ],

  生理学: [
    {
      content: '细胞内液与外液的主要阳离子分别是：',
      options: {
        A: 'Na+和K+',
        B: 'K+和Na+',
        C: 'Ca2+和Mg2+',
        D: 'Na+和Ca2+',
      },
      answer: ['B'],
      explanation:
        '细胞内液主要阳离子是K+，细胞外液主要阳离子是Na+。这种离子分布不对称是由Na+-K+-ATP酶维持的，是产生静息电位和动作电位的基础。',
      type: QuestionType.SINGLE_CHOICE,
      difficulty: QuestionDifficulty.EASY,
    },
    {
      content: '心肌细胞动作电位的平台期主要由哪种离子流形成？',
      options: {
        A: 'Na+内流',
        B: 'K+外流',
        C: 'Ca2+内流和K+外流',
        D: 'Cl-内流',
      },
      answer: ['C'],
      explanation:
        '心肌细胞动作电位平台期是由Ca2+内流和K+外流形成的。Ca2+内流使膜电位维持在一定水平，K+外流缓慢，两者平衡形成平台。这是心肌不应期长的原因。',
      type: QuestionType.SINGLE_CHOICE,
      difficulty: QuestionDifficulty.HARD,
    },
  ],

  病理学: [
    {
      content: '下列哪项属于可逆性细胞损伤？',
      options: {
        A: '脂肪变性',
        B: '坏死',
        C: '凋亡',
        D: '纤维化',
      },
      answer: ['A'],
      explanation:
        '脂肪变性是一种可逆性细胞损伤，当损伤因素消除后，细胞可恢复正常。坏死和凋亡是细胞死亡的方式，属于不可逆损伤。',
      type: QuestionType.SINGLE_CHOICE,
      difficulty: QuestionDifficulty.EASY,
    },
    {
      content: '恶性肿瘤与良性肿瘤的主要区别是：',
      options: {
        A: '肿瘤大小',
        B: '生长速度',
        C: '浸润性生长和转移',
        D: '是否有包膜',
      },
      answer: ['C'],
      explanation:
        '恶性肿瘤最本质的特征是浸润性生长和转移能力。良性肿瘤虽然也可生长较大，但呈膨胀性生长，有完整包膜，不发生转移。',
      type: QuestionType.SINGLE_CHOICE,
      difficulty: QuestionDifficulty.MEDIUM,
    },
    {
      content: '炎症时白细胞渗出的正确顺序是：',
      options: {
        A: '边集→黏附→游出→趋化',
        B: '趋化→边集→黏附→游出',
        C: '黏附→边集→趋化→游出',
        D: '边集→趋化→黏附→游出',
      },
      answer: ['A'],
      explanation:
        '白细胞渗出的顺序：边集（白细胞靠近血管壁）→黏附（通过黏附分子附着于内皮）→游出（穿过血管壁进入组织）→趋化（沿浓度梯度向炎症灶移动）。',
      type: QuestionType.SINGLE_CHOICE,
      difficulty: QuestionDifficulty.MEDIUM,
    },
  ],
};

/**
 * 执行题目种子数据填充（仅开发环境）
 * @param repo Question 仓库
 * @param subjectRepo Subject 仓库
 * @param subjectMap 科目 Map
 */
export async function seedQuestions(
  repo: Repository<Question>,
  subjectRepo: Repository<Subject>,
  subjectMap: Map<string, Subject>,
): Promise<void> {
  console.log('\n📝 开始填充示例题目数据...');

  let totalCreated = 0;

  for (const [subjectName, questions] of Object.entries(questionsData)) {
    const subject = subjectMap.get(subjectName);
    if (!subject) {
      console.log(`   ⚠️  科目不存在，跳过: ${subjectName}`);
      continue;
    }

    let created = 0;
    for (const data of questions) {
      // 检查是否已存在（按内容前50字符判断）
      const contentPrefix = data.content.substring(0, 50);
      const existing = await repo
        .createQueryBuilder('q')
        .where('q.subject_id = :subjectId', { subjectId: subject.id })
        .andWhere('q.content LIKE :content', { content: `${contentPrefix}%` })
        .getOne();

      if (existing) {
        continue;
      }

      // 创建题目
      const question = repo.create({
        id: IdGenerator.generate(),
        subjectId: subject.id,
        type: data.type,
        content: data.content,
        options: data.options,
        answer: data.answer,
        explanation: data.explanation,
        difficulty: data.difficulty,
        answerCount: 0,
        correctCount: 0,
        sourceFile: 'seed-data',
      });

      await repo.save(question);
      created++;
    }

    // 更新科目题目数量
    if (created > 0) {
      subject.questionCount += created;
      await subjectRepo.save(subject);
      console.log(`   ✅ ${subjectName}: 创建 ${created} 道题目`);
      totalCreated += created;
    } else {
      console.log(`   ⏭️  ${subjectName}: 题目已存在，跳过`);
    }
  }

  console.log(`📝 示例题目数据填充完成: 共创建 ${totalCreated} 道题目`);
}
