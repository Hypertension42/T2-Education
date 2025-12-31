# 积分模块（Points Module）

## 模块职责

负责用户积分账户管理、积分扣除与充值、积分交易记录查询。支持答题、AI 评估等业务场景的积分消费。

## 架构设计

- **Controller:** `src/modules/points/points.controller.ts` - 处理积分相关 HTTP 请求
- **Service:** `src/modules/points/points.service.ts` - 积分业务逻辑和事务管理
- **Entities:**
  - `src/modules/points/entities/points-account.entity.ts` - 积分账户实体
  - `src/modules/points/entities/points-transaction.entity.ts` - 积分交易记录实体
- **Module:** `src/modules/points/points.module.ts` - 模块配置

## 核心功能

### 1. 积分账户创建

- **实现位置:** `points.service.ts:createAccount()` (第 32 行)
- **调用场景:** 用户注册时自动创建积分账户（由 `AuthService.register()` 调用）
- **设计说明:**
  - 初始赠送 100 积分（可配置）
  - 支持事务内调用（接收 `queryRunner` 参数）
  - 与用户创建、协议签署在同一事务中完成，保证原子性

### 2. 积分扣除（核心功能）

- **实现位置:** `points.service.ts:deduct()` (第 73 行)
- **设计说明:**
  - 使用**数据库事务**确保积分扣除和交易记录的原子性
  - 使用**悲观锁**（`pessimistic_write`）防止并发扣除导致余额错误
  - 自动检查余额，不足时抛出异常
  - 同时更新账户余额和累计消费
  - 创建交易记录用于审计
- **调用场景:**
  - 答题：`QuestionsService.submitAnswer()` - 扣除 1 积分
  - AI 评估：`AiService.createEvaluation()` - 扣除 10 积分

### 3. 积分充值

- **实现位置:** `points.service.ts:recharge()` (第 125 行)
- **设计说明:**
  - 使用事务确保充值和交易记录的原子性
  - 同时更新账户余额和累计获得
  - 支持关联订单 ID（`relatedId`）
- **调用场景:** 充值订单支付成功回调

### 4. 积分账户查询

- **实现位置:** `points.controller.ts:getAccount()` (第 18 行)
- **接口路径:** `GET /api/points/account`
- **权限要求:** 需登录（`@UseGuards(JwtAuthGuard)`）
- **返回数据:**
  - `balance` - 当前余额
  - `totalEarned` - 累计获得
  - `totalSpent` - 累计消费

### 5. 交易记录查询

- **实现位置:** `points.controller.ts:getTransactions()` (第 29 行)
- **接口路径:** `GET /api/points/transactions?page=1&limit=20`
- **设计说明:**
  - 支持分页查询（默认每页 20 条）
  - 按时间倒序排序（最新记录在前）
  - 包含交易类型、金额、描述、时间等信息

## 数据库设计

### 主表：points_accounts（积分账户表）

- **字段:**
  - `user_id` (varchar, UK) - 关联用户 ID
  - `balance` (int) - 当前余额
  - `total_earned` (int) - 累计获得
  - `total_spent` (int) - 累计消费
- **索引:**
  - 唯一索引：`user_id`
- **关系:** 一对多 → `points_transactions`

### 关联表：points_transactions（积分交易记录表）

- **字段:**
  - `user_id` (varchar) - 关联用户 ID
  - `type` (enum) - 交易类型（recharge/answer/ai_evaluation/order）
  - `amount` (int) - 交易金额（正数为充值，负数为消费）
  - `balance_before` (int) - 交易前余额
  - `balance_after` (int) - 交易后余额
  - `status` (enum) - 交易状态（pending/success/failed/cancelled）
  - `related_id` (varchar, nullable) - 关联业务 ID（订单 ID、答题 ID 等）
  - `description` (varchar, nullable) - 交易描述
- **索引:**
  - 复合索引：`(user_id, created_at DESC)` - 用于按时间查询用户交易记录

### 关联表：answers（答题记录表）

- **关系:** `answers.id` → `points_transactions.related_id` (type='answer')
- **说明:** 答题消费 1 积分，交易记录中 `related_id` 存储答题记录 ID

### 关联表：ai_evaluations（AI 评估记录表）

- **关系:** `ai_evaluations.id` → `points_transactions.related_id` (type='ai_evaluation')
- **说明:** AI 评估消费 10 积分，交易记录中 `related_id` 存储评估记录 ID

### 关联表：orders（订单表）

- **关系:** `orders.id` → `points_transactions.related_id` (type='recharge')
- **说明:** 充值订单成功后增加积分，交易记录中 `related_id` 存储订单 ID

## 技术亮点

### 1. 并发安全设计

- **问题:** 用户同时提交多个答题请求，可能导致积分重复扣除或余额错误
- **解决方案:**
  - 使用**数据库悲观锁**（`pessimistic_write`）锁定账户记录
  - 事务中先锁定账户，再执行扣除操作
  - 确保同一时刻只有一个事务能修改账户余额

### 2. 事务原子性

- **用户注册场景:** 创建用户 + 签署协议 + 创建积分账户
  - 实现位置：`auth.service.ts:register()` (第 61 行)
  - 任意一步失败则全部回滚

- **积分扣除场景:** 扣除余额 + 更新统计 + 创建交易记录
  - 实现位置：`points.service.ts:deduct()` (第 80 行)
  - 确保积分扣除和记录创建的一致性

### 3. 审计追踪

- 所有积分变动都记录在 `points_transactions` 表
- 包含交易前后余额，便于对账和排查问题
- 支持按用户和时间范围查询历史记录

## 业务集成

### 与答题模块集成

- **调用位置:** `questions.service.ts:submitAnswer()` (第 XX 行)
- **积分消费:** 1 积分/次
- **流程:**
  1. 检查积分是否足够
  2. 扣除积分（创建交易记录）
  3. 保存答题记录
  4. 任意步骤失败则回滚

### 与 AI 评估模块集成

- **调用位置:** `ai.service.ts:createEvaluation()` (第 XX 行)
- **积分消费:** 10 积分/次
- **流程:**
  1. 检查积分是否足够
  2. 扣除积分（创建交易记录）
  3. 创建评估记录
  4. 调用 AI 服务生成评估
  5. 任意步骤失败则回滚

### 与认证模块集成

- **调用位置:** `auth.service.ts:register()` (第 78 行)
- **触发时机:** 用户注册成功后
- **初始积分:** 100 积分（赠送）

## 接口文档

详细接口参数和返回值见运行中的 Swagger 文档：`http://localhost:3001/api-docs`

## 文档维护说明

- 本文档遵循"文档即代码"原则
- 具体实现细节请查看源码和代码注释
- 模块架构调整时请同步更新本文档
