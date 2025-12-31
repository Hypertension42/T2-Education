# 🛠️ Migration 多分支合并工具包

## 📦 简介

这是一套用于解决团队多分支并行开发时 TypeORM Migration 冲突和合并问题的自动化工具。

**适用场景**:
- 团队成员在不同 feature 分支上并行开发
- 各自创建了 Migration 文件，时间戳可能冲突
- 需要统一合并到 develop/main 分支

**核心功能**:
- ✅ 自动收集所有分支的 Migration
- ✅ 检测时间戳冲突和重复文件
- ✅ 自动修复冲突（重新分配时间戳）
- ✅ 按正确顺序合并所有 Migration
- ✅ 生成详细的分析和合并报告

---

## 🚀 快速开始

### 1. 安装

将整个 `migration-tools` 目录复制到你的项目根目录：

```bash
# 项目结构
your-project/
├── backend/
│   └── src/
│       └── migrations/
├── migration-tools/          # 👈 工具包目录
│   ├── scripts/
│   ├── docs/
│   ├── templates/
│   └── README.md
└── ...
```

### 2. 执行

```bash
# 给脚本添加执行权限
chmod +x migration-tools/scripts/collect-migrations.sh

# 收集所有分支的 Migration
./migration-tools/scripts/collect-migrations.sh

# 分析冲突
node migration-tools/scripts/analyze-migrations.js

# 如果有冲突，修复冲突
node migration-tools/scripts/fix-migration-conflicts.js

# 合并 Migration
node migration-tools/scripts/merge-migrations.js

# 验证
cd backend && npm run build && npm run migration:run
```

### 3. 完成

提交合并后的 Migration 到 develop 分支，通知团队成员同步。

---

## 📁 目录结构

```
migration-tools/
├── README.md                           # 本文件
├── scripts/                            # 自动化脚本
│   ├── collect-migrations.sh          # 收集所有分支的 Migration
│   ├── analyze-migrations.js          # 分析冲突和重复
│   ├── fix-migration-conflicts.js     # 修复时间戳冲突
│   └── merge-migrations.js            # 合并所有 Migration
├── docs/                               # 详细文档
│   ├── migration-merge-guide.md       # 完整操作指南（8000+ 字）
│   ├── migration-merge-checklist.md   # 执行清单
│   └── pm-response-template.md        # 给 PM 的回复模板
└── templates/                          # 模板文件
    └── (预留)
```

---

## 🔧 工具说明

### 1. collect-migrations.sh

**功能**: 自动收集所有远程 feature 分支的 Migration 文件

**使用**:
```bash
./migration-tools/scripts/collect-migrations.sh
```

**输出**:
```
temp-migrations/
├── feature-payment/
│   ├── 1764583198663-CreatePointsPackagesTable.ts
│   └── ...
├── feature-user/
│   └── ...
└── feature-question/
    └── ...
```

---

### 2. analyze-migrations.js

**功能**: 分析所有 Migration，检测冲突和重复

**使用**:
```bash
node migration-tools/scripts/analyze-migrations.js
```

**输出**:
- 控制台显示分析结果
- 生成 `temp-migrations/analysis-report.json`

**检测内容**:
- ✅ 时间戳冲突（不同文件使用相同时间戳）
- ✅ 重复文件（相同文件出现在多个分支）
- ✅ 按时间戳排序的完整列表
- ✅ 与当前 develop 分支的对比

---

### 3. fix-migration-conflicts.js

**功能**: 自动为冲突的 Migration 分配新时间戳

**使用**:
```bash
node migration-tools/scripts/fix-migration-conflicts.js
```

**输出**:
- 控制台显示修复方案
- 生成 `temp-migrations/fix-plan.json`

**修复方式**:
- 保留第一个文件的时间戳
- 为后续冲突文件分配新时间戳（从最大时间戳 + 1秒开始）

---

### 4. merge-migrations.js

**功能**: 合并所有 Migration 到 `backend/src/migrations/`

**使用**:
```bash
node migration-tools/scripts/merge-migrations.js
```

**输出**:
- 备份当前 Migration 到 `temp-migrations/backup-{timestamp}/`
- 按时间戳顺序复制所有 Migration
- 生成 `temp-migrations/merge-report.json`

**特性**:
- ✅ 自动去重（相同内容的文件只保留一份）
- ✅ 自动备份（可回滚）
- ✅ 详细的合并统计

---

## 📖 详细文档

### 完整操作指南

查看 [docs/migration-merge-guide.md](docs/migration-merge-guide.md)

包含：
- 详细的步骤说明
- 常见问题解答
- 最佳实践建议
- 团队协作流程

### 执行清单

查看 [docs/migration-merge-checklist.md](docs/migration-merge-checklist.md)

包含：
- 执行前检查清单
- 分步骤操作指南
- 验证步骤
- 应急处理方案

### PM 回复模板

查看 [docs/pm-response-template.md](docs/pm-response-template.md)

包含：
- 给 PM 的方案说明
- 执行完成汇报模板
- 问题汇报模板

---

## ⚠️ 注意事项

### 执行前

1. ✅ 确保所有队员已将代码推送到远程仓库
2. ✅ 备份当前数据库（如有重要数据）
3. ✅ 通知团队成员暂停提交新的 Migration

### 执行中

1. ⚠️ 仔细查看分析报告，确认冲突情况
2. ⚠️ 修复冲突时，确保类名与文件名匹配
3. ⚠️ 合并前先在本地测试 Migration

### 执行后

1. ✅ 验证编译通过
2. ✅ 测试 Migration 执行成功
3. ✅ 通知团队成员同步

---

## 🔍 常见问题

### Q1: 脚本无法执行？

**A**: 添加执行权限
```bash
chmod +x migration-tools/scripts/collect-migrations.sh
```

### Q2: 无法切换分支？

**A**: 暂存当前修改
```bash
git stash
./migration-tools/scripts/collect-migrations.sh
git stash pop
```

### Q3: 时间戳冲突如何处理？

**A**: 运行修复脚本
```bash
node migration-tools/scripts/fix-migration-conflicts.js
```

然后选择：
- 方案 A: 通知队员在各自分支修改
- 方案 B: 你直接在队员分支上修改

### Q4: 合并后编译失败？

**A**: 检查类名是否与文件名匹配
```typescript
// 文件名: 1764583198664-CreatePaymentOrdersTable.ts
// 类名必须是: CreatePaymentOrdersTable1764583198664
export class CreatePaymentOrdersTable1764583198664 implements MigrationInterface {
  // ...
}
```

### Q5: Migration 执行失败？

**A**: 删除数据库重新运行
```bash
psql -U postgres -c "DROP DATABASE t2_education;"
psql -U postgres -c "CREATE DATABASE t2_education;"
npm run migration:run
```

---

## 🎯 最佳实践

### 1. 定期同步

建议每天或每周同步一次 develop 分支：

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

## 📊 工作流程图

```
┌─────────────────────────────────────────────────────────────┐
│  1. 收集 Migration (collect-migrations.sh)                  │
│     - 获取所有远程 feature 分支                              │
│     - 复制 Migration 文件到 temp-migrations/                │
└─────────────────────┬───────────────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────────┐
│  2. 分析冲突 (analyze-migrations.js)                        │
│     - 检测时间戳冲突                                         │
│     - 检测重复文件                                           │
│     - 生成分析报告                                           │
└─────────────────────┬───────────────────────────────────────┘
                      │
                      ▼
                 有冲突？
                 /    \
               是      否
               /        \
              ▼          ▼
┌──────────────────┐  ┌──────────────────────────────────────┐
│ 3. 修复冲突      │  │ 4. 合并 Migration (merge-migrations) │
│ (fix-conflicts)  │  │    - 备份当前 Migration              │
│ - 分配新时间戳   │  │    - 按时间戳排序复制                │
│ - 生成修复方案   │  │    - 自动去重                        │
└────────┬─────────┘  │    - 生成合并报告                    │
         │            └──────────────┬───────────────────────┘
         │                           │
         └───────────┬───────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│  5. 验证                                                     │
│     - 编译检查 (npm run build)                              │
│     - 测试 Migration (npm run migration:run)                │
└─────────────────────┬───────────────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────────┐
│  6. 提交到 develop                                           │
│     - git add backend/src/migrations/                       │
│     - git commit -m "chore: 合并所有分支的 Migration"       │
│     - git push origin develop                               │
└─────────────────────┬───────────────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────────┐
│  7. 通知团队成员同步                                         │
│     - 拉取 develop 分支                                      │
│     - 删除本地数据库                                         │
│     - 运行 Migration                                         │
└─────────────────────────────────────────────────────────────┘
```

---

## 🤝 贡献

欢迎提交 Issue 和 Pull Request 改进这个工具包！

---

## 📄 许可

MIT License

---

## 📞 支持

如有问题，请联系：
- 作者: [你的名字]
- 邮箱: [你的邮箱]

---

**最后更新**: 2025-01-03
**版本**: 1.0.0
