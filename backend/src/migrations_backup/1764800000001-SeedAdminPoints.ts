import { MigrationInterface, QueryRunner } from 'typeorm';

interface UserQueryResult {
  id: string;
}

interface PointsAccountQueryResult {
  id: string;
  balance: number;
}

/**
 * 为 admin 账号充值 9999 积分（开发测试用）
 * 账号：admin 密码：Admin@123456
 */
export class SeedAdminPoints1764800000001 implements MigrationInterface {
  name = 'SeedAdminPoints1764800000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 查找 admin 用户
    const adminUser = (await queryRunner.query(`
      SELECT id FROM "users" WHERE username = 'admin' LIMIT 1
    `)) as UserQueryResult[];

    if (adminUser && adminUser.length > 0) {
      const adminId = adminUser[0].id;
      const pointsToAdd = 9999;

      // 检查是否已有积分账户
      const existingAccount = (await queryRunner.query(
        `
        SELECT id, balance FROM "points_accounts" WHERE user_id = $1 LIMIT 1
      `,
        [adminId],
      )) as PointsAccountQueryResult[];

      if (existingAccount && existingAccount.length > 0) {
        // 更新现有账户
        const newBalance = existingAccount[0].balance + pointsToAdd;
        await queryRunner.query(
          `
          UPDATE "points_accounts"
          SET balance = $1, total_earned = total_earned + $2, updated_at = now()
          WHERE user_id = $3
        `,
          [newBalance, pointsToAdd, adminId],
        );

        // 添加交易记录
        await queryRunner.query(
          `
          INSERT INTO "points_transactions" (id, user_id, type, amount, balance, status, description, created_at, updated_at)
          VALUES (uuid_generate_v4(), $1, 'admin_adjust', $2, $3, 'success', '开发测试积分充值', now(), now())
        `,
          [adminId, pointsToAdd, newBalance],
        );
      } else {
        // 创建新账户
        await queryRunner.query(
          `
          INSERT INTO "points_accounts" (id, user_id, balance, total_earned, total_spent, created_at, updated_at)
          VALUES (uuid_generate_v4(), $1, $2, $2, 0, now(), now())
        `,
          [adminId, pointsToAdd],
        );

        // 添加交易记录
        await queryRunner.query(
          `
          INSERT INTO "points_transactions" (id, user_id, type, amount, balance, status, description, created_at, updated_at)
          VALUES (uuid_generate_v4(), $1, 'admin_adjust', $2, $2, 'success', '开发测试积分充值', now(), now())
        `,
          [adminId, pointsToAdd],
        );
      }

      console.log(`✅ 已为 admin 账号充值 ${pointsToAdd} 积分`);
    } else {
      console.log('⚠️ 未找到 admin 账号，跳过积分充值');
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // 回滚：找到 admin 账号并扣除积分
    const adminUser = (await queryRunner.query(`
      SELECT id FROM "users" WHERE username = 'admin' LIMIT 1
    `)) as UserQueryResult[];

    if (adminUser && adminUser.length > 0) {
      const adminId = adminUser[0].id;
      const pointsToRemove = 9999;

      // 删除对应的交易记录
      await queryRunner.query(
        `
        DELETE FROM "points_transactions"
        WHERE user_id = $1 AND description = '开发测试积分充值'
      `,
        [adminId],
      );

      // 扣除积分
      await queryRunner.query(
        `
        UPDATE "points_accounts"
        SET balance = GREATEST(balance - $1, 0), 
            total_earned = GREATEST(total_earned - $1, 0),
            updated_at = now()
        WHERE user_id = $2
      `,
        [pointsToRemove, adminId],
      );
    }
  }
}
