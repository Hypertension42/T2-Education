# 团队成员数据库同步指令

**重要**: 请所有团队成员按照以下步骤同步数据库

---

## ⚠️ 重要提醒

1. **此操作会清空本地数据库**，请提前备份重要数据
2. **必须按顺序执行**，不要跳过任何步骤
3. **遇到问题立即联系技术负责人**，不要自己瞎搞

---

## 📋 同步步骤

### 第一步：备份本地数据（如果需要）

如果你的本地数据库有重要数据，先备份：

```bash
# 备份数据库
PGPASSWORD=你的密码 /Library/PostgreSQL/18/bin/pg_dump -h localhost -p 5432 -U postgres -d workflow_db -F p -f ~/Desktop/my_workflow_db_backup.sql
```

---

### 第二步：拉取最新代码

```bash
# 切换到 develop 分支
git checkout develop

# 拉取最新代码
git pull origin develop

# 确认拉取成功
git log --oneline -3
```

**预期结果**: 应该看到最新的 commit 包含 "feat: 基于实际表结构合并所有分支的数据库"

---

### 第三步：删除本地数据库

```bash
# 连接到 PostgreSQL
PGPASSWORD=你的密码 /Library/PostgreSQL/18/bin/psql -h localhost -p 5432 -U postgres

# 在 psql 中执行
DROP DATABASE workflow_db;
CREATE DATABASE workflow_db;

# 退出 psql
\q
```

**注意**: 把 `你的密码` 替换成你的 PostgreSQL 密码

---

### 第四步：运行 Migration

```bash
# 进入后端目录
cd backend

# 运行 Migration
npm run migration:run
```

**预期结果**: 应该看到 13 个 Migration 成功执行

```
Migration InitialSchema1764426156000 has been executed successfully.
Migration AddPointsSystem1764426157000 has been executed successfully.
Migration AddAgreements1764500000000 has been executed successfully.
Migration CreatePointsPackagesTable1764583198663 has been executed successfully.
Migration CreatePaymentOrdersTable1764583198664 has been executed successfully.
Migration CreatePaymentNotificationsTable1764583198665 has been executed successfully.
Migration CreatePaymentRefundsTable1764583198666 has been executed successfully.
Migration SeedPointsPackages1764583198667 has been executed successfully.
Migration AddKnowledgePointsSystem1764600000000 has been executed successfully.
Migration AddQuestionImportSystem1764600000001 has been executed successfully.
Migration ReplaceWechatWithGenericPaymentFields1764746886906 has been executed successfully.
Migration RemovePaymentTypeColumn1764754436944 has been executed successfully.
Migration AddDeletedAtToPaymentOrders1764759690513 has been executed successfully.
```

---

### 第五步：验证编译

```bash
# 编译检查
npm run build
```

**预期结果**: 编译成功，0 errors

---

### 第六步：验证数据库

```bash
# 查看表数量
PGPASSWORD=你的密码 /Library/PostgreSQL/18/bin/psql -h localhost -p 5432 -U postgres -d workflow_db -c "\dt"
```

**预期结果**: 应该看到 **20 个表**

---

## ✅ 验证清单

同步完成后，请确认以下项目：

- [ ] 拉取了最新的 develop 分支代码
- [ ] 删除并重建了 workflow_db 数据库
- [ ] 运行了 Migration（13个全部成功）
- [ ] 编译成功（0 errors）
- [ ] 数据库有 20 个表

---

## 🆕 新增功能

本次合并新增了以下功能：

### 1. 知识点系统 ⭐
- **表**: knowledge_points, question_knowledge_points
- **功能**: 支持树形结构的知识点管理，可以创建多级知识点
- **用途**: 题目可以关联多个知识点，方便按知识点筛选题目

### 2. 题目导入系统 ⭐
- **表**: question_import_batches, question_import_items
- **功能**: 支持批量导入题目，包含 OCR 识别功能
- **用途**: 可以从 PDF、Word、Excel 等文件批量导入题目

---

## ❓ 常见问题

### Q1: 我的 Migration 执行失败了怎么办？

**A**:
1. 确保你删除了本地数据库
2. 确保你拉取了最新的代码
3. 重新执行第三步到第四步
4. 如果还是失败，联系技术负责人

---

### Q2: 我的编译失败了怎么办？

**A**:
1. 删除 node_modules 和 dist 目录
2. 重新安装依赖：`npm install`
3. 重新编译：`npm run build`
4. 如果还是失败，联系技术负责人

---

### Q3: 我有重要的测试数据怎么办？

**A**:
1. 先按照第一步备份数据
2. 完成同步后，可以手动导入需要的数据
3. 或者联系技术负责人帮你迁移数据

---

### Q4: 我可以不删除数据库，直接运行 Migration 吗？

**A**:
**不可以！** 因为三个分支的数据库结构不一致，直接运行 Migration 可能会失败或产生不可预期的结果。必须删除重建。

---

## 📞 联系方式

遇到问题请联系：
- 技术负责人: [你的名字]
- 微信群: [群名称]

---

## ✅ 完成确认

同步完成后，请在群里回复：

```
✅ [你的名字] 数据库同步完成
- 表数量: 20 个
- Migration: 13 个
- 编译状态: 成功
```

---

**文档生成时间**: 2025-12-03 23:40:00
**适用人员**: 所有后端开发人员
