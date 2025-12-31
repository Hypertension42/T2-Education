/**
 * 积分套餐种子数据
 */
import { Repository } from 'typeorm';
import { PointsPackage } from '../../modules/payment/entities/points-package.entity';
import { IdGenerator } from '../../shared/utils';

// 预设积分套餐数据
export const packagesData = [
  {
    name: '体验包',
    price: 10,
    basePoints: 100,
    bonusPoints: 0,
    totalPoints: 100,
    firstChargeDouble: false,
    isRecommended: false,
    isHot: false,
    sortOrder: 1,
  },
  {
    name: '基础包',
    price: 50,
    basePoints: 500,
    bonusPoints: 50,
    totalPoints: 550,
    firstChargeDouble: false,
    isRecommended: false,
    isHot: true,
    sortOrder: 2,
  },
  {
    name: '进阶包',
    price: 100,
    basePoints: 1000,
    bonusPoints: 200,
    totalPoints: 1200,
    firstChargeDouble: false,
    isRecommended: true,
    isHot: false,
    sortOrder: 3,
  },
  {
    name: '尊享包',
    price: 200,
    basePoints: 2000,
    bonusPoints: 600,
    totalPoints: 2600,
    firstChargeDouble: true,
    isRecommended: false,
    isHot: false,
    sortOrder: 4,
  },
];

/**
 * 执行积分套餐种子数据填充
 * @param repo PointsPackage 仓库
 */
export async function seedPointsPackages(
  repo: Repository<PointsPackage>,
): Promise<void> {
  console.log('\n💰 开始填充积分套餐数据...');

  let created = 0;
  let skipped = 0;

  for (const data of packagesData) {
    // 检查是否已存在（按名称判断）
    const existing = await repo.findOne({ where: { name: data.name } });

    if (existing) {
      console.log(`   ⏭️  套餐已存在: ${data.name}`);
      skipped++;
      continue;
    }

    // 创建新套餐
    const pkg = repo.create({
      id: IdGenerator.generate(),
      ...data,
      isActive: true,
    });

    await repo.save(pkg);
    console.log(
      `   ✅ 套餐创建成功: ${data.name} (¥${data.price} -> ${data.totalPoints}积分)`,
    );
    created++;
  }

  console.log(
    `💰 积分套餐数据填充完成: 创建 ${created} 个, 跳过 ${skipped} 个`,
  );
}
