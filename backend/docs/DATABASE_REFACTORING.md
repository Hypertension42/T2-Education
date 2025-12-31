# T2 Education 后端数据模型重构文档

> **文档版本**：v1.0
> **最后更新**：2025-01-29
> **变更类型**：数据模型重构
> **影响范围**：后端数据库层

---

## 📋 变更概述

本次提交完成了 T2 Education 后端项目的数据模型设计与实现，将业务需求（医学题库答题系统）转化为完整的数据库实体结构和迁移文件。

### 关键变更

- ✅ 创建 9 个核心业务实体
- ✅ 生成初始数据库迁移文件
- ✅ 建立统一的 BaseEntity 基类
- ✅ 配置 TypeORM 使用 migration 管理

---

## 🎯 业务背景

### 项目定位

T2 Education 是一个**医学方向同等学力学生的在线学习平台**，核心功能包括：

1. **题库答题**：用户按科目进行随机抽题答题
2. **错题管理**：自动收集错题，支持错题回顾
3. **AI评估**：基于错题分析用户薄弱点，提供学习建议
4. **积分系统**：答题消耗积分，AI评估消耗积分
5. **商城订单**：用户购买积分，支持微信支付

### 原有问题

之前的数据模型设计存在以下问题：

- ❌ **业务偏差**：设计了课程选课系统（Course, Chapter, Lesson, Enrollment）
- ❌ **不符需求**：实际需求是题库答题系统
- ❌ **冗余实体**：包含不必要的实体和字段

### 重构目标

- ✅ 重新设计符合题库业务的数据模型
- ✅ 建立清晰的实体关系
- ✅ 遵循 TypeORM 和 NestJS 最佳实践
- ✅ 为后续开发提供稳固的数据基础

---

## 🗄️ 数据模型设计

### 实体关系图 (ERD)

```
┌─────────────┐
│    User     │
│  (用户)     │
└──────┬──────┘
       │
       ├─── 1:1 ──→ PointsAccount (积分账户)
       │
       ├─── 1:N ──→ Answer (答题记录)
       │
       ├─── 1:N ──→ WrongQuestion (错题集)
       │
       ├─── 1:N ──→ PointsTransaction (积分交易)
       │
       ├─── 1:N ──→ Order (订单)
       │
       └─── 1:N ──→ AiEvaluation (AI评估)

┌─────────────┐
│   Subject   │
│  (科目)     │
└──────┬──────┘
       │
       └─── 1:N ──→ Question (题目)
                         │
                         ├─── 1:N ──→ Answer
                         │
                         └─── 1:N ──→ WrongQuestion
```

---

## 📊 实体详细说明

### 1. User (用户表) - `users`

**用途**：存储系统用户信息（学生、管理员）

**关键字段**：

| 字段 | 类型 | 说明 | 索引/约束 |
|------|------|------|---------|
| id | uuid | 主键 | PK |
| username | varchar(50) | 用户名 | UNIQUE, INDEX |
| email | varchar(100) | 邮箱 | UNIQUE, INDEX |
| password | varchar | 密码（哈希） | select: false |
| role | enum | 角色 (student/admin) | - |
| status | enum | 状态 (active/inactive/banned) | - |
| fullName | varchar(100) | 真实姓名 | nullable |
| avatar | varchar(500) | 头像URL | nullable |
| lastLoginAt | timestamp | 最后登录时间 | nullable |

**设计要点**：
- ✅ 使用 UUIDv7 作为主键（时间排序，分布式友好）
- ✅ password 字段 `select: false`（默认不查询，安全）
- ✅ username 和 email 建立索引（优化登录查询）
- ✅ 使用枚举类型管理角色和状态

---

### 2. Subject (科目表) - `subjects`

**用途**：医学科目分类（内科学、外科学等）

**关键字段**：

| 字段 | 类型 | 说明 | 索引/约束 |
|------|------|------|---------|
| id | uuid | 主键 | PK |
| name | varchar(100) | 科目名称 | UNIQUE, INDEX |
| description | text | 科目描述 | nullable |
| questionCount | int | 题目数量 | default: 0 |
| isActive | boolean | 是否启用 | default: true |

**设计要点**：
- ✅ name 唯一约束（同一科目不重复）
- ✅ questionCount 统计字段（优化查询性能）

---

### 3. Question (题目表) - `questions`

**用途**：存储题库中的题目

**关键字段**：

| 字段 | 类型 | 说明 | 索引/约束 |
|------|------|------|---------|
| id | uuid | 主键 | PK |
| subjectId | uuid | 所属科目 | FK, INDEX |
| type | enum | 题型 (single_choice/multiple_choice) | - |
| content | text | 题干内容 | - |
| options | jsonb | 选项 `{"A":"选项A", "B":"选项B"}` | - |
| answer | jsonb | 正确答案 `["A"]` 或 `["A","C"]` | - |
| explanation | text | 解析 | nullable |
| difficulty | enum | 难度 (easy/medium/hard) | default: medium |
| answerCount | int | 答题次数 | default: 0 |
| correctCount | int | 答对次数 | default: 0 |
| sourceFile | varchar(500) | PDF来源文件 | nullable |

**设计要点**：
- ✅ 使用 PostgreSQL `jsonb` 类型存储选项和答案（灵活、可查询）
- ✅ answerCount 和 correctCount 用于统计题目难度
- ✅ sourceFile 记录题目来源（PDF OCR 解析）
- ✅ subjectId 外键索引（优化按科目查询）

---

### 4. Answer (答题记录表) - `answers`

**用途**：记录用户的每次答题行为

**关键字段**：

| 字段 | 类型 | 说明 | 索引/约束 |
|------|------|------|---------|
| id | uuid | 主键 | PK |
| userId | uuid | 用户ID | FK |
| questionId | uuid | 题目ID | FK |
| userAnswer | jsonb | 用户答案 `["B"]` | - |
| isCorrect | boolean | 是否正确 | - |
| timeSpent | int | 答题用时（秒） | nullable |
| pointsCost | int | 消耗积分 | default: 1 |

**索引**：
- `(userId, questionId)` 复合索引

**设计要点**：
- ✅ 记录完整答题过程（答案、耗时、积分）
- ✅ 支持后续数据分析（用户学习行为）

---

### 5. WrongQuestion (错题集表) - `wrong_questions`

**用途**：自动收集用户错题

**关键字段**：

| 字段 | 类型 | 说明 | 索引/约束 |
|------|------|------|---------|
| id | uuid | 主键 | PK |
| userId | uuid | 用户ID | FK, INDEX |
| questionId | uuid | 题目ID | FK |
| wrongCount | int | 错误次数 | default: 1 |
| lastWrongAt | timestamp | 最后错误时间 | default: NOW() |
| isMastered | boolean | 是否已掌握 | default: false |

**唯一约束**：`(userId, questionId)`

**设计要点**：
- ✅ 唯一约束防止重复记录
- ✅ wrongCount 统计错误次数
- ✅ isMastered 标记是否掌握（后续可实现复习提醒）

---

### 6. PointsAccount (积分账户表) - `points_accounts`

**用途**：用户积分账户

**关键字段**：

| 字段 | 类型 | 说明 | 索引/约束 |
|------|------|------|---------|
| id | uuid | 主键 | PK |
| userId | uuid | 用户ID | FK, UNIQUE |
| balance | int | 当前余额 | default: 0 |
| totalEarned | int | 累计充值 | default: 0 |
| totalSpent | int | 累计消费 | default: 0 |

**关系**：1:1 → User

**设计要点**：
- ✅ userId 唯一约束（一个用户一个账户）
- ✅ 分别统计充值和消费（便于对账）

---

### 7. PointsTransaction (积分交易表) - `points_transactions`

**用途**：记录所有积分变动

**关键字段**：

| 字段 | 类型 | 说明 | 索引/约束 |
|------|------|------|---------|
| id | uuid | 主键 | PK |
| userId | uuid | 用户ID | FK |
| type | enum | 交易类型 | - |
| amount | int | 金额（正/负） | - |
| balance | int | 交易后余额 | - |
| status | enum | 状态 | default: success |
| description | text | 描述 | nullable |
| relatedId | uuid | 关联ID | nullable |

**交易类型**：
- `purchase`: 购买积分
- `answer`: 答题消费
- `ai_evaluation`: AI评估消费
- `refund`: 退款
- `admin_adjust`: 管理员调整

**索引**：`(userId, createdAt)`

**设计要点**：
- ✅ 记录交易后余额（对账和审计）
- ✅ relatedId 关联具体业务（如答题记录ID、订单ID）

---

### 8. Order (订单表) - `orders`

**用途**：积分购买订单

**关键字段**：

| 字段 | 类型 | 说明 | 索引/约束 |
|------|------|------|---------|
| id | uuid | 主键 | PK |
| orderNo | varchar(32) | 订单号 | UNIQUE, INDEX |
| userId | uuid | 用户ID | FK |
| type | enum | 订单类型 | - |
| amount | decimal(10,2) | 金额（元） | - |
| points | int | 积分数量 | - |
| status | enum | 订单状态 | default: pending |
| paymentMethod | enum | 支付方式 | nullable |
| transactionNo | varchar(64) | 支付流水号 | nullable |
| paidAt | timestamp | 支付时间 | nullable |
| cancelledAt | timestamp | 取消时间 | nullable |
| refundedAt | timestamp | 退款时间 | nullable |
| remark | text | 备注 | nullable |

**订单状态**：pending → paid → (cancelled/refunded)

**设计要点**：
- ✅ orderNo 唯一订单号（业务主键）
- ✅ 使用 decimal 存储金额（精确计算）
- ✅ 完整的订单状态流转
- ✅ onDelete: RESTRICT（保留订单历史）

---

### 9. AiEvaluation (AI评估表) - `ai_evaluations`

**用途**：AI评估记录

**关键字段**：

| 字段 | 类型 | 说明 | 索引/约束 |
|------|------|------|---------|
| id | uuid | 主键 | PK |
| userId | uuid | 用户ID | FK |
| weakPoints | jsonb | 薄弱点分析 | nullable |
| suggestions | text | 学习建议 | nullable |
| status | enum | 状态 | default: pending |
| pointsCost | int | 消耗积分 | default: 10 |
| completedAt | timestamp | 完成时间 | nullable |

**状态流转**：pending → processing → completed/failed

**设计要点**：
- ✅ weakPoints 使用 jsonb 存储结构化分析结果
- ✅ 支持异步评估（pending → processing → completed）

---

## 🏗️ 基础设施

### BaseEntity 基类

**位置**：`src/shared/entities/base.entity.ts`

**提供功能**：
- ✅ UUIDv7 主键自动生成
- ✅ 创建时间（createdAt）
- ✅ 更新时间（updatedAt）
- ✅ 软删除时间（deletedAt）

**代码**：
```typescript
export abstract class BaseEntity {
  @PrimaryColumn('uuid')
  id: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at', nullable: true })
  deletedAt: Date | null;

  @BeforeInsert()
  generateId() {
    if (!this.id) {
      this.id = IdGenerator.generate();  // UUIDv7
    }
  }
}
```

**优势**：
- ✅ 统一管理通用字段
- ✅ UUIDv7 时间排序特性
- ✅ 软删除支持（数据不丢失）

---

### IdGenerator 工具类

**位置**：`src/shared/utils/id-generator.ts`

**功能**：生成 UUIDv7

**UUIDv7 优势**：
- ✅ 时间排序（便于索引）
- ✅ 分布式唯一（无需中心协调）
- ✅ 比自增ID更安全（不暴露数据量）

---

## 🔄 数据库迁移

### 迁移文件

**位置**：`src/migrations/1764426156000-InitialSchema.ts`

**内容**：
- ✅ 创建 9 张表的 SQL
- ✅ 创建所有索引
- ✅ 创建所有外键约束
- ✅ 支持回滚（down 方法）

### 迁移命令

```bash
# 运行迁移（创建数据库表）
npm run migration:run

# 回滚迁移（删除数据库表）
npm run migration:revert

# 生成新迁移（实体变更后）
npm run migration:generate -- DescriptiveName
```

### TypeORM 配置

**运行时配置**（`src/config/database.config.ts`）：
```typescript
{
  entities: ['dist/**/*.entity.js'],  // 编译后的JS
  migrations: ['dist/migrations/*.js'],
  synchronize: false,  // ✅ 必须关闭
}
```

**CLI 配置**（`src/config/data-source.ts`）：
```typescript
{
  entities: ['src/**/*.entity.ts'],  // 源码TS文件
  migrations: ['src/migrations/*.ts'],
  synchronize: false,
}
```

---

## 📐 设计原则

### 1. 业务导向

- ✅ 实体设计完全符合业务需求
- ✅ 字段命名清晰表达业务含义
- ✅ 关系设计支持业务场景

### 2. 性能优化

- ✅ 关键字段建立索引（username, email, subjectId）
- ✅ 复合索引优化查询（userId + questionId）
- ✅ 使用 JSONB 提高灵活性（options, answer）
- ✅ 统计字段减少计算（questionCount, answerCount）

### 3. 数据安全

- ✅ 软删除保护数据（deletedAt）
- ✅ 敏感字段保护（password select: false）
- ✅ 外键约束保证一致性
- ✅ 唯一约束防止重复

### 4. 可扩展性

- ✅ JSONB 字段支持灵活扩展
- ✅ 枚举类型易于新增状态
- ✅ BaseEntity 统一扩展

---

## 🔍 索引策略

### 单列索引

```sql
-- 用户表
CREATE INDEX "IDX_users_username" ON "users" ("username");
CREATE INDEX "IDX_users_email" ON "users" ("email");

-- 科目表
CREATE INDEX "IDX_subjects_name" ON "subjects" ("name");

-- 题目表
CREATE INDEX "IDX_questions_subject_id" ON "questions" ("subject_id");

-- 错题集表
CREATE INDEX "IDX_wrong_questions_user" ON "wrong_questions" ("user_id");

-- 积分账户表
CREATE INDEX "IDX_points_accounts_user" ON "points_accounts" ("user_id");
```

### 复合索引

```sql
-- 答题记录表
CREATE INDEX "IDX_answers_user_question" ON "answers" ("user_id", "question_id");

-- 积分交易表
CREATE INDEX "IDX_points_transactions_user_created" ON "points_transactions" ("user_id", "created_at");

-- 订单表
CREATE INDEX "IDX_orders_user_created" ON "orders" ("user_id", "created_at");

-- AI评估表
CREATE INDEX "IDX_ai_evaluations_user_created" ON "ai_evaluations" ("user_id", "created_at");
```

### 唯一索引

```sql
-- 订单号唯一索引
CREATE UNIQUE INDEX "IDX_orders_order_no" ON "orders" ("order_no");
```

---

## 🔗 外键约束

### CASCADE 级联删除

**使用场景**：删除父记录时，子记录也应删除

```sql
-- 删除用户时，删除其积分账户
ALTER TABLE "points_accounts"
ADD CONSTRAINT "FK_points_accounts_user"
FOREIGN KEY ("user_id") REFERENCES "users"("id")
ON DELETE CASCADE;

-- 删除用户时，删除其答题记录
ALTER TABLE "answers"
ADD CONSTRAINT "FK_answers_user"
FOREIGN KEY ("user_id") REFERENCES "users"("id")
ON DELETE CASCADE;
```

### RESTRICT 限制删除

**使用场景**：删除父记录前，必须先处理子记录

```sql
-- 删除用户前，必须先处理订单
ALTER TABLE "orders"
ADD CONSTRAINT "FK_orders_user"
FOREIGN KEY ("user_id") REFERENCES "users"("id")
ON DELETE RESTRICT;
```

---

## 📦 项目结构变更

### 删除的文件

```
src/modules/courses/           # 课程模块（不符合业务需求）
  ├── entities/
  │   ├── course.entity.ts     # ❌ 删除
  │   ├── chapter.entity.ts    # ❌ 删除
  │   ├── lesson.entity.ts     # ❌ 删除
  │   └── progress.entity.ts   # ❌ 删除
src/modules/users/entities/
  └── enrollment.entity.ts     # ❌ 删除（选课记录）
```

### 新增的文件

```
src/shared/entities/
  ├── base.entity.ts           # ✅ 新增（基础实体类）
  └── index.ts

src/modules/users/entities/
  └── user.entity.ts           # ✅ 修改（移除不必要字段）

src/modules/questions/entities/
  ├── subject.entity.ts        # ✅ 新增
  ├── question.entity.ts       # ✅ 新增
  ├── answer.entity.ts         # ✅ 新增
  ├── wrong-question.entity.ts # ✅ 新增
  └── index.ts

src/modules/points/entities/
  ├── points-account.entity.ts      # ✅ 新增
  ├── points-transaction.entity.ts  # ✅ 新增
  └── index.ts

src/modules/orders/entities/
  ├── order.entity.ts          # ✅ 新增
  └── index.ts

src/modules/ai/entities/
  ├── ai-evaluation.entity.ts  # ✅ 新增
  └── index.ts

src/migrations/
  └── 1764426156000-InitialSchema.ts  # ✅ 新增
```

---

## ✅ 质量保证

### 编译检查

```bash
npm run build
```

**结果**：✅ 通过，无 TypeScript 错误

### 代码规范检查

```bash
npm run lint
```

**结果**：✅ 通过，符合 ESLint 规范

### 代码审查

- ✅ TypeORM 配置符合最佳实践
- ✅ 实体设计遵循 SOLID 原则
- ✅ 索引配置合理
- ✅ 外键约束正确
- ✅ 安全措施完善

**详细报告**：参见 `docs/CODE_REVIEW_REPORT.md`

---

## 🚀 部署指南

### 1. 配置环境变量

```bash
# 复制环境变量模板
cp .env.example .env

# 编辑 .env 文件，填写实际配置
DB_HOST=your_db_host
DB_PORT=5432
DB_USERNAME=your_db_username
DB_PASSWORD=your_db_password
DB_DATABASE=t2_education
```

### 2. 创建数据库

```bash
# PostgreSQL 命令
createdb t2_education
```

### 3. 运行迁移

```bash
# 创建数据库表
npm run migration:run
```

**预期输出**：
```
query: SELECT * FROM "migrations"
query: CREATE TABLE "users" ...
query: CREATE TABLE "subjects" ...
...
Migration InitialSchema1764426156000 has been executed successfully.
```

### 4. 验证

```bash
# PostgreSQL 命令行
psql t2_education

# 查看表
\dt

# 预期输出
Schema |      Name            | Type  | Owner
-------+----------------------+-------+-------
public | migrations           | table | user
public | users                | table | user
public | subjects             | table | user
public | questions            | table | user
public | answers              | table | user
public | wrong_questions      | table | user
public | points_accounts      | table | user
public | points_transactions  | table | user
public | orders               | table | user
public | ai_evaluations       | table | user
```

---

## 📝 开发建议

### 下一步开发

1. **创建 Controller 和 Service**
   ```
   src/modules/users/
     ├── users.controller.ts
     ├── users.service.ts
     └── users.module.ts
   ```

2. **创建 DTO**
   ```
   src/modules/users/dto/
     ├── create-user.dto.ts
     ├── update-user.dto.ts
     └── login.dto.ts
   ```

3. **实现认证授权**
   - JWT Guards
   - Role-based access control

4. **添加 Swagger 文档**
   - `@ApiTags()`, `@ApiOperation()`, `@ApiResponse()`

5. **编写单元测试**
   - Service 层测试
   - Controller 层测试

### 最佳实践

1. **Repository 模式**
   ```typescript
   @Injectable()
   export class UserRepository {
     constructor(
       @InjectRepository(User)
       private repository: Repository<User>,
     ) {}

     async findByEmail(email: string): Promise<User | null> {
       return this.repository.findOne({ where: { email } });
     }
   }
   ```

2. **DTO 验证**
   ```typescript
   export class CreateUserDto {
     @IsEmail()
     @IsNotEmpty()
     email: string;

     @IsString()
     @MinLength(8)
     password: string;
   }
   ```

3. **异常处理**
   ```typescript
   async findOne(id: string): Promise<User> {
     const user = await this.repository.findOne({ where: { id } });
     if (!user) {
       throw new NotFoundException(`User #${id} not found`);
     }
     return user;
   }
   ```

---

## 🔧 常见问题

### Q1: 为什么使用 UUIDv7 而不是自增 ID？

**A**: UUIDv7 优势：
- ✅ 分布式友好（不需要中心协调）
- ✅ 时间排序（类似自增ID的优势）
- ✅ 更安全（不暴露数据量）
- ✅ 支持离线生成

### Q2: 为什么使用 JSONB 存储选项和答案？

**A**: JSONB 优势：
- ✅ 灵活（支持不同题型的选项格式）
- ✅ 可查询（PostgreSQL 支持 JSONB 查询）
- ✅ 性能好（二进制格式，比 JSON 快）
- ✅ 索引支持（可对 JSONB 字段建索引）

### Q3: 为什么 synchronize 必须设为 false？

**A**: synchronize=true 的风险：
- ❌ 可能丢失数据（修改字段名）
- ❌ 不可回滚
- ❌ 无变更历史
- ❌ 生产环境禁止使用

正确方式：使用 migration 管理数据库结构。

### Q4: 如何修改实体结构？

**A**: 标准流程：
```bash
# 1. 修改实体文件
# 2. 生成迁移
npm run migration:generate -- DescriptiveName

# 3. 审查生成的迁移文件
# 4. 运行迁移
npm run migration:run

# 5. 如有问题，回滚
npm run migration:revert
```

### Q5: 软删除如何工作？

**A**: 软删除机制：
```typescript
// 软删除（设置 deletedAt）
await repository.softDelete(id);

// 查询时自动排除软删除记录
await repository.find();  // 不包含已删除

// 查询包括软删除
await repository.find({ withDeleted: true });

// 恢复软删除
await repository.restore(id);
```

---

## 📚 参考资源

### 项目文档

- [代码审查报告](./CODE_REVIEW_REPORT.md)
- [项目需求](../temp-项目需求.md)

### 技术文档

- [NestJS 官方文档](https://docs.nestjs.com/)
- [TypeORM 官方文档](https://typeorm.io/)
- [PostgreSQL 官方文档](https://www.postgresql.org/docs/)

### 最佳实践

- [NestJS Best Practices](https://github.com/nestjs/nest/blob/master/sample/)
- [TypeORM Best Practices](https://typeorm.io/migrations)

---

## 👥 团队协作

### 获取最新代码

```bash
git pull origin main
npm install
npm run migration:run
```

### 提交代码

```bash
# 1. 确保编译通过
npm run build

# 2. 确保 lint 通过
npm run lint

# 3. 提交代码
git add .
git commit -m "feat: implement user authentication"
git push origin feature/your-feature
```

### 代码审查清单

- [ ] 编译通过（`npm run build`）
- [ ] Lint 通过（`npm run lint`）
- [ ] 测试通过（`npm run test`）
- [ ] 实体变更已生成 migration
- [ ] Migration 已测试（up 和 down）
- [ ] API 文档已更新（Swagger）

---

## 📞 联系方式

如有问题，请联系：

- **项目负责人**：[Your Name]
- **技术支持**：[Your Email]
- **Issue 跟踪**：[GitHub Issues]

---

**文档维护**：请在修改数据模型后及时更新本文档
