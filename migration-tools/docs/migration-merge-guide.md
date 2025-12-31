# 多分支 Migration 合并指南

## 📋 背景

团队成员在不同的 feature 分支上并行开发，各自创建了 Migration 文件。现在需要将所有分支的 Migration 统一合并到 `develop` 分支。

## 🎯 目标

1. 收集所有分支的 Migration 文件
2. 检测并解决时间戳冲突
3. 按正确顺序合并到 develop 分支
4. 确保所有团队成员的数据库结构一致

---

## 🚀 快速开始

### 前置条件

1. 确保所有队员已将代码推送到远程仓库
2. 你有权限访问所有 feature 分支
3. 已安装 Node.js 和 Git

### 执行步骤

```bash
# 1. 给脚本添加执行权限
chmod +x scripts/collect-migrations.sh

# 2. 收集所有分支的 Migration
./scripts/collect-migrations.sh

# 3. 分析 Migration（检测冲突）
node scripts/analyze-migrations.js

# 4. 如果有冲突，修复冲突
node scripts/fix-migration-conflicts.js

# 5. 合并所有 Migration
node scripts/merge-migrations.js

# 6. 验证编译
cd backend && npm run build

# 7. 测试 Migration
npm run migration:run

# 8. 提交到 develop
git add backend/src/migrations/
git commit -m "chore: 合并所有分支的 Migration"
git push origin develop
```

---

## 📖 详细说明

### 步骤 1: 收集 Migration

**脚本**: `scripts/collect-migrations.sh`

**功能**:
- 自动获取所有远程 feature 分支
- 切换到每个分支并复制 Migration 文件
- 保存到 `temp-migrations/` 目录

**输出**:
```
temp-migrations/
├── feature-payment/
│   ├── 1764583198663-CreatePointsPackagesTable.ts
│   ├── 1764583198664-CreatePaymentOrdersTable.ts
│   └── ...
├── feature-user/
│   ├── 1764500000000-AddAgreements.ts
│   └── ...
└── feature-question/
    └── ...
```

### 步骤 2: 分析 Migration

**脚本**: `scripts/analyze-migrations.js`

**功能**:
- 检测时间戳冲突（两个不同的 Migration 使用相同时间戳）
- 检测重复的 Migration（相同的 Migration 出现在多个分支）
- 按时间戳排序显示所有 Migration
- 对比当前 develop 分支，找出新增的 Migration

**输出示例**:
```
🔍 开始分析 Migration 文件...

📋 找到 3 个分支:

🌿 feature-payment: 5 个 Migration
🌿 feature-user: 3 个 Migration
🌿 feature-question: 2 个 Migration

================================================================================

🔴 发现时间戳冲突:

  时间戳: 1764583198664
    - feature-payment: 1764583198664-CreatePaymentOrdersTable.ts
    - feature-user: 1764583198664-AddUserProfile.ts

================================================================================

📊 所有 Migration (按时间戳排序):

01. [feature-payment         ] 1764426156000-InitialSchema.ts
    时间: 2024-11-29 13:59:16
    类名: InitialSchema1764426156000

02. [feature-payment         ] 1764426157000-AddPointsSystem.ts
    时间: 2024-11-29 13:59:17
    类名: AddPointsSystem1764426157000

...

================================================================================

💡 建议:

🔴 必须解决时间戳冲突:
   运行: node scripts/fix-migration-conflicts.js
```

### 步骤 3: 修复冲突

**脚本**: `scripts/fix-migration-conflicts.js`

**功能**:
- 自动为冲突的 Migration 分配新的时间戳
- 生成修复方案（`temp-migrations/fix-plan.json`）
- 提供详细的修复步骤

**输出示例**:
```
🔧 开始修复 Migration 时间戳冲突...

🔍 发现 1 个时间戳冲突

处理冲突 1/1:
  时间戳: 1764583198664
  文件1: 1764583198664-CreatePaymentOrdersTable.ts (feature-payment)
  文件2: 1764583198664-AddUserProfile.ts (feature-user)
  ✅ 将 feature-user 的文件重命名为:
     1764762500000-AddUserProfile.ts

================================================================================

📋 修复方案已生成: ./temp-migrations/fix-plan.json

📝 修复步骤:

1. 分支: feature-user
   文件: 1764583198664-AddUserProfile.ts -> 1764762500000-AddUserProfile.ts

⚠️  注意: 需要手动执行以下操作:

1. 通知对应分支的开发者
2. 让他们重命名 Migration 文件
3. 修改文件内的类名（时间戳部分）
4. 重新提交到各自的分支
```

**修复方案**:

方案 A（推荐）：通知队员修改
```bash
# 队员在自己的分支上执行
cd backend/src/migrations
mv 1764583198664-AddUserProfile.ts 1764762500000-AddUserProfile.ts

# 修改文件内的类名
# 将 AddUserProfile1764583198664 改为 AddUserProfile1764762500000

git add .
git commit -m "fix: 修复 Migration 时间戳冲突"
git push
```

方案 B：你直接修改
```bash
# 切换到队员的分支
git checkout feature-user

# 重命名文件
cd backend/src/migrations
mv 1764583198664-AddUserProfile.ts 1764762500000-AddUserProfile.ts

# 修改类名（使用 sed 或手动编辑）
sed -i '' 's/AddUserProfile1764583198664/AddUserProfile1764762500000/g' 1764762500000-AddUserProfile.ts

git add .
git commit -m "fix: 修复 Migration 时间戳冲突"
git push

# 切回你的分支
git checkout develop
```

### 步骤 4: 合并 Migration

**脚本**: `scripts/merge-migrations.js`

**功能**:
- 备份当前 develop 的 Migration
- 按时间戳顺序复制所有 Migration 到 `backend/src/migrations/`
- 自动去重（相同内容的文件只保留一份）
- 生成合并报告

**输出示例**:
```
🔀 开始合并 Migration...

📊 总共 10 个 Migration

💾 备份当前 Migration...
   备份到: ./temp-migrations/backup-1764762600000

📝 合并 Migration:

01. ✅ 复制: 1764426156000-InitialSchema.ts (来自 feature-payment)
02. ✅ 复制: 1764426157000-AddPointsSystem.ts (来自 feature-payment)
03. ⏭️  跳过 (已存在): 1764500000000-AddAgreements.ts
04. ✅ 复制: 1764583198663-CreatePointsPackagesTable.ts (来自 feature-payment)
...

================================================================================

📊 合并统计:

  ✅ 新增/覆盖: 7 个
  ⏭️  跳过: 3 个
  📁 总计: 10 个

📄 合并报告已保存到: ./temp-migrations/merge-report.json

================================================================================

✅ Migration 合并完成！

📝 下一步:

1. 检查合并后的 Migration:
   ls -la backend/src/migrations/

2. 编译检查:
   cd backend && npm run build

3. 测试 Migration:
   npm run migration:run

4. 提交到 develop:
   git add backend/src/migrations/
   git commit -m "chore: 合并所有分支的 Migration"
   git push origin develop
```

---

## 🔍 验证步骤

### 1. 编译检查

```bash
cd backend
npm run build
```

**预期结果**: 编译成功，0 errors

### 2. 测试 Migration

```bash
# 先备份数据库（如果有重要数据）
pg_dump -U postgres t2_education > backup.sql

# 删除数据库并重建
DROP DATABASE t2_education;
CREATE DATABASE t2_education;

# 运行所有 Migration
npm run migration:run
```

**预期结果**: 所有 Migration 按顺序执行成功

### 3. 检查数据库结构

```bash
# 连接数据库
psql -U postgres -d t2_education

# 查看所有表
\dt

# 查看 Migration 执行记录
SELECT * FROM migrations ORDER BY timestamp;
```

---

## 📤 通知团队成员

### 方案 A：重置数据库（推荐）

**通知内容**:

```
📢 数据库 Migration 已统一到 develop 分支

请所有队员执行以下步骤同步数据库：

1. 拉取最新 develop 分支
   git checkout develop
   git pull origin develop

2. 删除本地数据库并重建
   DROP DATABASE t2_education;
   CREATE DATABASE t2_education;

3. 运行 Migration
   cd backend
   npm run migration:run

4. 验证编译
   npm run build

⚠️ 注意：此操作会清空本地数据库，请提前备份重要数据！
```

### 方案 B：增量更新

**通知内容**:

```
📢 数据库 Migration 已更新

请所有队员执行以下步骤：

1. 拉取最新 develop 分支
   git checkout develop
   git pull origin develop

2. 运行新的 Migration
   cd backend
   npm run migration:run

3. 验证编译
   npm run build

如果遇到 Migration 错误，请联系我。
```

---

## ⚠️ 常见问题

### Q1: 收集脚本无法切换分支

**原因**: 本地有未提交的修改

**解决**:
```bash
# 暂存当前修改
git stash

# 重新运行收集脚本
./scripts/collect-migrations.sh

# 恢复修改
git stash pop
```

### Q2: 分析脚本报告时间戳冲突

**原因**: 两个不同的 Migration 使用了相同的时间戳

**解决**: 运行 `node scripts/fix-migration-conflicts.js`，按提示修复

### Q3: 合并后编译失败

**原因**: Migration 文件中的类名与文件名不匹配

**解决**:
```bash
# 检查错误信息
npm run build

# 手动修正类名
# 确保类名格式为: ClassName{timestamp}
```

### Q4: Migration 执行失败

**原因**:
- 数据库已有部分表结构
- Migration 顺序错误
- SQL 语法错误

**解决**:
```bash
# 方案 1: 重置数据库
DROP DATABASE t2_education;
CREATE DATABASE t2_education;
npm run migration:run

# 方案 2: 回滚到特定版本
npm run migration:revert
```

---

## 📊 文件说明

### 生成的文件

```
temp-migrations/
├── feature-payment/          # 各分支的 Migration 文件
├── feature-user/
├── feature-question/
├── analysis-report.json      # 分析报告
├── fix-plan.json            # 修复方案
├── merge-report.json        # 合并报告
└── backup-{timestamp}/      # 备份的 Migration
```

### 报告文件格式

**analysis-report.json**:
```json
{
  "stats": {
    "totalBranches": 3,
    "totalMigrations": 10,
    "conflicts": 1,
    "duplicates": 0
  },
  "migrations": [...],
  "conflicts": [...],
  "duplicates": [...]
}
```

**merge-report.json**:
```json
{
  "timestamp": "2025-01-03T12:00:00.000Z",
  "totalMigrations": 10,
  "copied": 7,
  "skipped": 3,
  "migrations": [...]
}
```

---

## 🎯 最佳实践

### 1. 定期同步

建议每天同步一次 develop 分支的 Migration：

```bash
git checkout develop
git pull origin develop
npm run migration:run
```

### 2. 避免时间戳冲突

创建 Migration 时使用当前时间戳：

```bash
# 生成时间戳
node -e "console.log(Date.now())"

# 使用生成的时间戳创建 Migration
# 例如: 1764762700000-AddNewFeature.ts
```

### 3. 提交前检查

提交 Migration 前务必检查：

```bash
# 编译检查
npm run build

# 测试 Migration
npm run migration:run
npm run migration:revert
npm run migration:run
```

### 4. 清晰的命名

Migration 文件名应清晰描述变更内容：

```
✅ 好的命名:
1764762700000-AddUserProfileTable.ts
1764762800000-AddEmailIndexToUsers.ts
1764762900000-RemoveDeprecatedOrdersTable.ts

❌ 不好的命名:
1764762700000-Update.ts
1764762800000-Fix.ts
1764762900000-Migration.ts
```

---

## 📞 联系方式

如有问题，请联系：
- Migration 负责人: [你的名字]
- 技术支持: [团队技术负责人]

---

**最后更新**: 2025-01-03
