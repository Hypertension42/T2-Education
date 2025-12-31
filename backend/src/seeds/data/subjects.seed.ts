/**
 * 科目种子数据
 * 医学考研核心科目
 */
import { Repository } from 'typeorm';
import { Subject } from '../../modules/questions/entities/subject.entity';
import { IdGenerator } from '../../shared/utils';

// 预设科目数据
export const subjectsData = [
  {
    name: '内科学',
    description:
      '内科学是临床医学的基础学科，涵盖呼吸、循环、消化、泌尿、血液、内分泌等系统疾病的诊断与治疗。',
  },
  {
    name: '外科学',
    description:
      '外科学研究外科疾病的病因、诊断、治疗和预防，包括普外、骨科、泌尿外科、神经外科等。',
  },
  {
    name: '妇产科学',
    description: '妇产科学涵盖妇科疾病、妊娠分娩、产后护理及计划生育等内容。',
  },
  {
    name: '儿科学',
    description: '儿科学研究从胎儿到青春期儿童的生长发育、疾病防治等内容。',
  },
  {
    name: '诊断学',
    description:
      '诊断学是临床医学的基础课程，包括症状学、体格检查、实验室检查、影像学检查等内容。',
  },
  {
    name: '生理学',
    description: '生理学研究人体正常生命活动规律，是医学基础课程之一。',
  },
  {
    name: '病理学',
    description:
      '病理学研究疾病的病因、发病机制、形态结构变化及其规律，是临床与基础医学的桥梁学科。',
  },
];

/**
 * 执行科目种子数据填充
 * @param repo Subject 仓库
 * @returns 创建的科目 Map（name -> entity）
 */
export async function seedSubjects(
  repo: Repository<Subject>,
): Promise<Map<string, Subject>> {
  console.log('\n📚 开始填充科目数据...');

  const subjectMap = new Map<string, Subject>();
  let created = 0;
  let skipped = 0;

  for (const data of subjectsData) {
    // 检查是否已存在
    const existing = await repo.findOne({ where: { name: data.name } });

    if (existing) {
      console.log(`   ⏭️  科目已存在: ${data.name}`);
      subjectMap.set(data.name, existing);
      skipped++;
      continue;
    }

    // 创建新科目
    const subject = repo.create({
      id: IdGenerator.generate(),
      name: data.name,
      description: data.description,
      questionCount: 0,
      isActive: true,
    });

    await repo.save(subject);
    subjectMap.set(data.name, subject);
    console.log(`   ✅ 科目创建成功: ${data.name}`);
    created++;
  }

  console.log(`📚 科目数据填充完成: 创建 ${created} 个, 跳过 ${skipped} 个`);
  return subjectMap;
}
