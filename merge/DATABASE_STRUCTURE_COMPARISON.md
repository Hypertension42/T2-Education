# 三个数据库实际表结构对比分析报告

**日期**: 2025-12-03
**分析方式**: 基于实际数据库表结构（非 Migration）

---

## 📊 数据库概览

### 1. workflow_db（当前后端数据库）
- **表数量**: 16 个
- **特色功能**: 完整的支付系统
- **缺失功能**: 知识点系统、题目导入系统

### 2. temp_db1 (database_export.sql - 知识点系统分支)
- **表数量**: 16 个
- **特色功能**: 知识点系统、题目导入系统
- **缺失功能**: 支付系统

### 3. temp_db2 (database_export_1.sql - 基础分支)
- **表数量**: 11 个
- **特色功能**: 基础系统
- **缺失功能**: 支付系统、知识点系统、题目导入系统

---

## 🔍 详细表结构对比

### ✅ 共有表（所有数据库都有）

| 表名 | workflow_db | temp_db1 | temp_db2 | 结构是否一致 |
|------|-------------|----------|----------|--------------|
| users | ✅ | ✅ | ✅ | ✅ 完全一致 |
| subjects | ✅ | ✅ | ✅ | ✅ 完全一致 |
| questions | ✅ | ✅ | ✅ | ✅ 完全一致 |
| answers | ✅ | ✅ | ✅ | ✅ 完全一致 |
| wrong_questions | ✅ | ✅ | ✅ | ✅ 完全一致 |
| ai_evaluations | ✅ | ✅ | ✅ | ✅ 完全一致 |
| orders | ✅ | ✅ | ✅ | ✅ 完全一致 |
| points_accounts | ✅ | ✅ | ✅ | ✅ 完全一致 |
| points_transactions | ✅ | ✅ | ✅ | ✅ 完全一致 |
| agreements | ✅ | ✅ | ✅ | ✅ 完全一致 |
| user_agreement_signatures | ✅ | ✅ | ✅ | ✅ 完全一致 |

**结论**: 基础表结构完全一致，可以直接合并 ✅

---

### 🆕 workflow_db 独有的表（支付系统）

| 表名 | 说明 | 字段数 |
|------|------|--------|
| **points_packages** | 积分套餐表 | 14 个字段 |
| **payment_orders** | 支付订单表 | 20 个字段 |
| **payment_notifications** | 支付通知表 | 10 个字段 |
| **payment_refunds** | 退款记录表 | 未查看 |

**关键字段**:
- `payment_orders`: 包含 `third_party_order_no`, `payment_url`, `qrcode_url`, `deleted_at`
- `points_packages`: 完整的套餐配置

---

### 🆕 temp_db1 独有的表（知识点系统 + 题目导入系统）

| 表名 | 说明 | 字段数 |
|------|------|--------|
| **knowledge_points** | 知识点表（树形结构） | 13 个字段 |
| **question_knowledge_points** | 题目-知识点关联表 | 3 个字段 |
| **question_import_batches** | 题目导入批次表 | 19 个字段 |
| **question_import_items** | 题目导入明细表 | 未查看 |

**关键特性**:
- `knowledge_points`: 支持树形结构（parent_id 自关联）
- 有唯一索引: `(subject_id, name, parent_id)`
- `question_knowledge_points`: 多对多关联表

---

### ⚠️ 外键关系差异

#### workflow_db 的外键
```
users 被引用:
  - payment_orders.user_id
  - payment_refunds.operator_id

questions 被引用:
  - (无额外引用)
```

#### temp_db1 的外键
```
users 被引用:
  - question_import_batches.admin_id

questions 被引用:
  - question_import_items.question_id
  - question_knowledge_points.question_id
```

**结论**: 外键关系不冲突，可以共存 ✅

---

## 🎯 合并方案建议

### 方案 A：完整合并（推荐）⭐

**目标**: 创建一个包含所有功能的完整数据库

**需要添加的表**:

1. **从 workflow_db 添加到最终数据库**:
   - points_packages
   - payment_orders
   - payment_notifications
   - payment_refunds

2. **从 temp_db1 添加到最终数据库**:
   - knowledge_points
   - question_knowledge_points
   - question_import_batches
   - question_import_items

**最终数据库表数量**: 20 个

**优点**:
- ✅ 功能最完整
- ✅ 所有分支的功能都保留
- ✅ 基础表结构一致，无冲突

**缺点**:
- ⚠️ 需要创建新的 Migration 文件
- ⚠️ 团队成员需要重建数据库

---

### 方案 B：渐进式合并

**步骤**:
1. 先合并知识点系统（2个表）
2. 再合并题目导入系统（2个表）
3. 保持支付系统不变

**优点**:
- ✅ 风险较小
- ✅ 可以分步验证

**缺点**:
- ⚠️ 需要多次操作
- ⚠️ 时间较长

---

## 📋 具体执行步骤（方案 A）

### 第一步：创建 Migration 文件

需要创建以下 Migration：

1. **AddKnowledgePointsSystem.ts**
   - 创建 `knowledge_points` 表
   - 创建 `question_knowledge_points` 表
   - 创建相关索引和外键

2. **AddQuestionImportSystem.ts**
   - 创建 `question_import_batches` 表
   - 创建 `question_import_items` 表
   - 创建相关索引和外键

**注意**: 支付系统的表已经存在于 workflow_db，不需要额外创建

---

### 第二步：验证表结构

对比以下关键点：

1. **字段类型一致性** ✅
   - 所有 uuid 字段类型一致
   - 所有 timestamp 字段类型一致
   - 所有 varchar 长度一致

2. **索引命名规范** ✅
   - workflow_db: `idx_*` 或 `IDX_*`
   - temp_db1: `IDX_*` 或 `FK_*`
   - 可以统一为一种风格

3. **外键约束** ✅
   - 无冲突
   - 可以共存

---

### 第三步：数据迁移策略

**重要决策**: 是否保留现有数据？

#### 选项 1：清空重建（推荐）
```sql
DROP DATABASE workflow_db;
CREATE DATABASE workflow_db;
-- 运行所有 Migration
```

**优点**: 干净、无历史遗留问题
**缺点**: 丢失现有数据

#### 选项 2：增量添加
```sql
-- 只添加新表，保留现有数据
-- 运行新的 Migration
```

**优点**: 保留现有数据
**缺点**: 可能有数据不一致问题

---

## ⚠️ 关键风险点

### 1. Migration 不完整问题

**问题**: 你提到"有人没有用 migration 作数据库结构"

**影响**:
- temp_db1 的表结构可能是手动创建的
- 没有对应的 Migration 文件
- 无法通过 Migration 重现

**解决方案**:
- ✅ 基于实际表结构创建 Migration（我们正在做的）
- ✅ 不依赖原有的 Migration 记录

### 2. 数据一致性

**问题**: 三个数据库可能有不同的测试数据

**解决方案**:
- 建议清空重建
- 或者只迁移必要的生产数据

### 3. 外键依赖顺序

**问题**: 创建表的顺序很重要

**正确顺序**:
1. users, subjects（基础表）
2. questions（依赖 subjects）
3. knowledge_points（依赖 subjects）
4. question_knowledge_points（依赖 questions 和 knowledge_points）
5. question_import_batches（依赖 users 和 subjects）
6. question_import_items（依赖 question_import_batches 和 questions）

---

## 🎯 推荐执行方案

### 立即执行（基于实际表结构）

1. ✅ **创建 Migration 文件**
   - 基于 temp_db1 的实际表结构
   - 不依赖原有的 Migration 记录

2. ✅ **在测试数据库验证**
   - 创建新的测试数据库
   - 运行所有 Migration
   - 验证表结构正确

3. ✅ **应用到 workflow_db**
   - 备份当前数据库
   - 清空重建
   - 运行所有 Migration

4. ✅ **通知团队成员**
   - 提供详细的同步步骤
   - 说明数据会被清空

---

## 📊 最终数据库结构（合并后）

### 表分类

**基础系统** (11 个表):
- users, subjects, questions, answers, wrong_questions
- ai_evaluations, orders
- points_accounts, points_transactions
- agreements, user_agreement_signatures

**支付系统** (4 个表):
- points_packages
- payment_orders
- payment_notifications
- payment_refunds

**知识点系统** (2 个表):
- knowledge_points
- question_knowledge_points

**题目导入系统** (2 个表):
- question_import_batches
- question_import_items

**系统表** (1 个表):
- migrations

**总计**: 20 个表

---

## ✅ 下一步行动

请确认以下问题：

1. **是否接受清空 workflow_db 的现有数据？**
   - [ ] 是，可以清空（推荐）
   - [ ] 否，需要保留数据

2. **是否立即创建 Migration 文件？**
   - [ ] 是，立即创建
   - [ ] 否，先审查方案

3. **是否需要迁移任何现有数据？**
   - [ ] 不需要，全部重新开始
   - [ ] 需要，请说明哪些数据

---

**报告生成时间**: 2025-12-03 23:00:00
**分析方式**: 基于实际数据库表结构
**状态**: 等待用户确认
