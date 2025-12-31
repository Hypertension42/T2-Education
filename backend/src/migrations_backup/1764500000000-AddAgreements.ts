import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * 协议签署功能数据库迁移
 * - agreements: 协议表，存储协议内容和版本
 * - user_agreement_signatures: 用户协议签署记录表
 */
export class AddAgreements1764500000000 implements MigrationInterface {
  name = 'AddAgreements1764500000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 检查表是否已存在（兼容已有数据库）
    const agreementsTableExists = await queryRunner.hasTable('agreements');
    if (agreementsTableExists) {
      return; // 表已存在，跳过整个 migration
    }

    // 协议表
    await queryRunner.query(`
      CREATE TABLE "agreements" (
        "id" uuid NOT NULL,
        "code" varchar(50) NOT NULL,
        "title" varchar(200) NOT NULL,
        "content" text NOT NULL,
        "version" varchar(20) NOT NULL,
        "is_required" boolean NOT NULL DEFAULT true,
        "is_active" boolean NOT NULL DEFAULT false,
        "published_at" timestamp,
        "created_at" timestamp NOT NULL DEFAULT now(),
        "updated_at" timestamp NOT NULL DEFAULT now(),
        "deleted_at" timestamp,
        CONSTRAINT "PK_agreements" PRIMARY KEY ("id")
      )
    `);

    // 同一协议代码+版本唯一
    await queryRunner.query(`
      CREATE UNIQUE INDEX "IDX_agreements_code_version" ON "agreements" ("code", "version")
    `);

    // 快速查询当前生效协议
    await queryRunner.query(`
      CREATE INDEX "IDX_agreements_code_active" ON "agreements" ("code", "is_active")
    `);

    // 用户协议签署记录表
    await queryRunner.query(`
      CREATE TABLE "user_agreement_signatures" (
        "id" uuid NOT NULL,
        "user_id" uuid NOT NULL,
        "agreement_id" uuid NOT NULL,
        "signature_type" varchar(20) NOT NULL,
        "related_order_id" uuid,
        "ip_address" varchar(45),
        "user_agent" varchar(500),
        "signed_at" timestamp NOT NULL DEFAULT now(),
        "created_at" timestamp NOT NULL DEFAULT now(),
        "updated_at" timestamp NOT NULL DEFAULT now(),
        "deleted_at" timestamp,
        CONSTRAINT "PK_user_agreement_signatures" PRIMARY KEY ("id")
      )
    `);

    // 查询用户是否签署过某协议
    await queryRunner.query(`
      CREATE INDEX "IDX_signatures_user_agreement" ON "user_agreement_signatures" ("user_id", "agreement_id")
    `);

    // 按场景查询用户签署记录
    await queryRunner.query(`
      CREATE INDEX "IDX_signatures_user_type" ON "user_agreement_signatures" ("user_id", "signature_type")
    `);

    // 外键: user_id -> users
    await queryRunner.query(`
      ALTER TABLE "user_agreement_signatures"
      ADD CONSTRAINT "FK_signatures_user"
      FOREIGN KEY ("user_id") REFERENCES "users"("id")
      ON DELETE CASCADE
    `);

    // 外键: agreement_id -> agreements
    await queryRunner.query(`
      ALTER TABLE "user_agreement_signatures"
      ADD CONSTRAINT "FK_signatures_agreement"
      FOREIGN KEY ("agreement_id") REFERENCES "agreements"("id")
      ON DELETE RESTRICT
    `);

    // 外键: related_order_id -> orders (可选)
    await queryRunner.query(`
      ALTER TABLE "user_agreement_signatures"
      ADD CONSTRAINT "FK_signatures_order"
      FOREIGN KEY ("related_order_id") REFERENCES "orders"("id")
      ON DELETE SET NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // 删除外键
    await queryRunner.query(
      `ALTER TABLE "user_agreement_signatures" DROP CONSTRAINT "FK_signatures_order"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_agreement_signatures" DROP CONSTRAINT "FK_signatures_agreement"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_agreement_signatures" DROP CONSTRAINT "FK_signatures_user"`,
    );

    // 删除索引和表
    await queryRunner.query(`DROP INDEX "IDX_signatures_user_type"`);
    await queryRunner.query(`DROP INDEX "IDX_signatures_user_agreement"`);
    await queryRunner.query(`DROP TABLE "user_agreement_signatures"`);

    await queryRunner.query(`DROP INDEX "IDX_agreements_code_active"`);
    await queryRunner.query(`DROP INDEX "IDX_agreements_code_version"`);
    await queryRunner.query(`DROP TABLE "agreements"`);
  }
}
