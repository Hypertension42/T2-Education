import { DataSource } from 'typeorm';
import * as dotenv from 'dotenv';

dotenv.config();

// 数据库查询结果类型定义
interface TableInfo {
  table_name: string;
}

interface ColumnInfo {
  column_name: string;
  udt_name: string;
}

interface SubjectInfo {
  name: string;
  question_count: number;
}

interface DifficultyInfo {
  difficulty: string;
  count: number;
}

interface UserIdResult {
  id: string;
}

interface AccountResult {
  id: string;
  balance: number;
}

const dataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  username: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_DATABASE || 't2_education',
});

async function setup() {
  try {
    await dataSource.initialize();
    console.log('数据库连接成功');

    // 0. 确保 uuid-ossp 扩展已启用
    await dataSource.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);
    console.log('✓ 启用 uuid-ossp 扩展');

    // 1. 创建枚举类型
    await dataSource.query(`
      DO $$ BEGIN
        CREATE TYPE "exam_session_status_enum" AS ENUM ('in_progress', 'completed', 'abandoned');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);
    console.log('✓ 创建枚举类型');

    // 2. 创建考试会话表
    await dataSource.query(`
      CREATE TABLE IF NOT EXISTS "exam_sessions" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMP,
        "user_id" uuid NOT NULL,
        "subject_id" uuid NOT NULL,
        "name" varchar(200) NOT NULL,
        "config" jsonb NOT NULL DEFAULT '{}',
        "question_ids" jsonb NOT NULL DEFAULT '[]',
        "score_config" jsonb NOT NULL DEFAULT '{}',
        "total_score" int NOT NULL DEFAULT 100,
        "status" "exam_session_status_enum" NOT NULL DEFAULT 'in_progress',
        "time_limit" int,
        "time_spent" int DEFAULT 0,
        "score" int,
        "correct_count" int DEFAULT 0,
        "wrong_count" int DEFAULT 0,
        "started_at" TIMESTAMP NOT NULL DEFAULT now(),
        "completed_at" TIMESTAMP,
        CONSTRAINT "PK_exam_sessions" PRIMARY KEY ("id")
      )
    `);
    console.log('✓ 创建 exam_sessions 表');

    // 3. 创建考试答题记录表
    await dataSource.query(`
      CREATE TABLE IF NOT EXISTS "exam_answers" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMP,
        "exam_session_id" uuid NOT NULL,
        "question_id" uuid NOT NULL,
        "sequence" int NOT NULL,
        "user_answer" jsonb,
        "is_correct" boolean,
        "score" int DEFAULT 0,
        "max_score" int NOT NULL,
        "time_spent" int DEFAULT 0,
        "is_answered" boolean NOT NULL DEFAULT false,
        "added_to_wrong_book" boolean NOT NULL DEFAULT false,
        CONSTRAINT "PK_exam_answers" PRIMARY KEY ("id")
      )
    `);
    console.log('✓ 创建 exam_answers 表');

    // 4. 创建索引
    await dataSource.query(
      `CREATE INDEX IF NOT EXISTS "IDX_exam_sessions_user_id" ON "exam_sessions" ("user_id")`,
    );
    await dataSource.query(
      `CREATE INDEX IF NOT EXISTS "IDX_exam_sessions_subject_id" ON "exam_sessions" ("subject_id")`,
    );
    await dataSource.query(
      `CREATE INDEX IF NOT EXISTS "IDX_exam_sessions_status" ON "exam_sessions" ("status")`,
    );
    await dataSource.query(
      `CREATE INDEX IF NOT EXISTS "IDX_exam_answers_exam_session_id" ON "exam_answers" ("exam_session_id")`,
    );
    await dataSource.query(
      `CREATE INDEX IF NOT EXISTS "IDX_exam_answers_question_id" ON "exam_answers" ("question_id")`,
    );
    await dataSource.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS "IDX_exam_answers_session_question" ON "exam_answers" ("exam_session_id", "question_id")`,
    );
    console.log('✓ 创建索引');

    // 5. 添加外键
    const addForeignKey = async (name: string, sql: string) => {
      try {
        await dataSource.query(sql);
      } catch (e: unknown) {
        if (e instanceof Error && !e.message.includes('already exists'))
          throw e;
      }
    };

    await addForeignKey(
      'FK_exam_sessions_user_id',
      `
      ALTER TABLE "exam_sessions" ADD CONSTRAINT "FK_exam_sessions_user_id"
      FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE
    `,
    );
    await addForeignKey(
      'FK_exam_sessions_subject_id',
      `
      ALTER TABLE "exam_sessions" ADD CONSTRAINT "FK_exam_sessions_subject_id"
      FOREIGN KEY ("subject_id") REFERENCES "subjects"("id") ON DELETE CASCADE
    `,
    );
    await addForeignKey(
      'FK_exam_answers_exam_session_id',
      `
      ALTER TABLE "exam_answers" ADD CONSTRAINT "FK_exam_answers_exam_session_id"
      FOREIGN KEY ("exam_session_id") REFERENCES "exam_sessions"("id") ON DELETE CASCADE
    `,
    );
    await addForeignKey(
      'FK_exam_answers_question_id',
      `
      ALTER TABLE "exam_answers" ADD CONSTRAINT "FK_exam_answers_question_id"
      FOREIGN KEY ("question_id") REFERENCES "questions"("id") ON DELETE CASCADE
    `,
    );
    console.log('✓ 创建外键');

    // 6. 为 admin 充值积分
    const adminResult = await dataSource.query<UserIdResult[]>(
      `SELECT id FROM "users" WHERE username = 'admin' LIMIT 1`,
    );

    if (adminResult.length > 0) {
      const adminId = adminResult[0].id;
      const accountResult = await dataSource.query<AccountResult[]>(
        `SELECT id, balance FROM "points_accounts" WHERE user_id = $1 LIMIT 1`,
        [adminId],
      );

      if (accountResult.length > 0) {
        const newBalance = accountResult[0].balance + 9999;
        await dataSource.query(
          `
          UPDATE "points_accounts" SET balance = $1, total_earned = total_earned + 9999, updated_at = now() WHERE user_id = $2
        `,
          [newBalance, adminId],
        );
        await dataSource.query(
          `
          INSERT INTO "points_transactions" (id, user_id, type, amount, balance, status, description, created_at, updated_at)
          VALUES (uuid_generate_v4(), $1, 'admin_adjust', 9999, $2, 'success', '开发测试积分充值', now(), now())
        `,
          [adminId, newBalance],
        );
        console.log(`✓ 为 admin 充值 9999 积分，当前余额: ${newBalance}`);
      } else {
        await dataSource.query(
          `
          INSERT INTO "points_accounts" (id, user_id, balance, total_earned, total_spent, created_at, updated_at)
          VALUES (uuid_generate_v4(), $1, 9999, 9999, 0, now(), now())
        `,
          [adminId],
        );
        await dataSource.query(
          `
          INSERT INTO "points_transactions" (id, user_id, type, amount, balance, status, description, created_at, updated_at)
          VALUES (uuid_generate_v4(), $1, 'admin_adjust', 9999, 9999, 'success', '开发测试积分充值', now(), now())
        `,
          [adminId],
        );
        console.log('✓ 为 admin 创建积分账户并充值 9999 积分');
      }
    } else {
      console.log('⚠ 未找到 admin 账号');
    }

    // 7. 验证表结构
    const tables = await dataSource.query<TableInfo[]>(`
      SELECT table_name FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name IN ('exam_sessions', 'exam_answers')
    `);
    console.log('✓ 验证表存在:', tables.map((t) => t.table_name).join(', '));

    console.log('\n✅ 考试系统设置完成！');
  } catch (error) {
    console.error('设置失败:', error);
    process.exit(1);
  } finally {
    await dataSource.destroy();
  }
}

// 添加检查命令
if (process.argv.includes('--check')) {
  async function check() {
    try {
      await dataSource.initialize();
      console.log('数据库连接成功\n');

      // 检查表
      const tables = await dataSource.query<TableInfo[]>(`
        SELECT table_name FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name IN ('exam_sessions', 'exam_answers')
      `);
      console.log('表:', tables.map((t) => t.table_name).join(', '));

      // 检查 exam_sessions 结构
      const cols = await dataSource.query<ColumnInfo[]>(`
        SELECT column_name, data_type, udt_name FROM information_schema.columns
        WHERE table_name = 'exam_sessions' ORDER BY ordinal_position
      `);
      console.log('\nexam_sessions 列:');
      cols.forEach((c) => console.log(`  - ${c.column_name}: ${c.udt_name}`));

      // 检查科目和题目
      const subjects = await dataSource.query<SubjectInfo[]>(
        `SELECT id, name, question_count FROM subjects WHERE is_active = true`,
      );
      console.log('\n可用科目:');
      subjects.forEach((s) =>
        console.log(`  - ${s.name}: ${s.question_count} 题`),
      );

      const questions = await dataSource.query<DifficultyInfo[]>(
        `SELECT COUNT(*) as count, difficulty FROM questions GROUP BY difficulty`,
      );
      console.log('\n题目统计:');
      questions.forEach((q) =>
        console.log(`  - ${q.difficulty}: ${q.count} 题`),
      );
    } finally {
      await dataSource.destroy();
    }
  }
  void check();
} else {
  void setup();
}
