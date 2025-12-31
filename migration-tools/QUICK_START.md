# ⚡ 快速开始指南

## 🎯 5 分钟快速上手

### 第一步：准备工作（1 分钟）

```bash
# 1. 确保所有队员已推送代码到远程
# 2. 给脚本添加执行权限
chmod +x migration-tools/scripts/collect-migrations.sh
```

---

### 第二步：收集 Migration（2 分钟）

```bash
./migration-tools/scripts/collect-migrations.sh
```

**预期输出**:
```
🔍 开始收集所有分支的 Migration...
📍 当前分支: develop
📋 获取所有远程分支...
🌿 找到以下 feature 分支:
  feature/payment
  feature/user
  feature/question
✅ Migration 收集完成！
```

---

### 第三步：分析冲突（1 分钟）

```bash
node migration-tools/scripts/analyze-migrations.js
```

**如果没有冲突** → 跳到第五步
**如果有冲突** → 继续第四步

---

### 第四步：修复冲突（5-10 分钟）

```bash
node migration-tools/scripts/fix-migration-conflicts.js
```

**查看修复方案**:
```bash
cat temp-migrations/fix-plan.json
```

**选择修复方式**:

#### 方式 A：通知队员修改（推荐）
将 `fix-plan.json` 发给对应队员，让他们修改

#### 方式 B：你直接修改（快速）
```bash
# 切换到队员分支
git checkout feature-xxx

# 重命名文件（根据 fix-plan.json）
cd backend/src/migrations
mv {旧文件名} {新文件名}

# 修改类名
sed -i '' 's/{旧类名}/{新类名}/g' {新文件名}

# 提交
git add . && git commit -m "fix: 修复 Migration 时间戳冲突" && git push

# 切回 develop
git checkout develop
```

**修复后重新执行第二、三步**

---

### 第五步：合并 Migration（1 分钟）

```bash
node migration-tools/scripts/merge-migrations.js
```

**预期输出**:
```
✅ Migration 合并完成！
📊 合并统计:
  ✅ 新增/覆盖: 7 个
  ⏭️  跳过: 3 个
  📁 总计: 10 个
```

---

### 第六步：验证（2 分钟）

```bash
# 编译检查
cd backend && npm run build

# 测试 Migration
psql -U postgres -c "DROP DATABASE IF EXISTS t2_education;"
psql -U postgres -c "CREATE DATABASE t2_education;"
npm run migration:run
```

**预期结果**: 所有 Migration 执行成功

---

### 第七步：提交（1 分钟）

```bash
git add backend/src/migrations/
git commit -m "chore: 合并所有分支的 Migration"
git push origin develop
```

---

### 第八步：通知团队（1 分钟）

**发送以下消息到团队群**:

```
📢 数据库 Migration 已统一到 develop 分支

请所有队员执行以下步骤同步：

1. 拉取最新 develop 分支
   git checkout develop
   git pull origin develop

2. 删除本地数据库并重建
   psql -U postgres -c "DROP DATABASE t2_education;"
   psql -U postgres -c "CREATE DATABASE t2_education;"

3. 运行 Migration
   cd backend
   npm run migration:run

4. 验证编译
   npm run build

⚠️ 此操作会清空本地数据库，请提前备份重要数据！
```

---

## ✅ 完成！

总耗时：约 15-30 分钟

---

## 🆘 遇到问题？

### 问题 1: 脚本无法执行
```bash
chmod +x migration-tools/scripts/collect-migrations.sh
```

### 问题 2: 无法切换分支
```bash
git stash
./migration-tools/scripts/collect-migrations.sh
git stash pop
```

### 问题 3: 编译失败
检查类名是否与文件名匹配

### 问题 4: Migration 失败
```bash
# 删除数据库重新运行
psql -U postgres -c "DROP DATABASE t2_education;"
psql -U postgres -c "CREATE DATABASE t2_education;"
npm run migration:run
```

---

## 📖 需要更多帮助？

查看完整文档：
- [完整操作指南](docs/migration-merge-guide.md)
- [执行清单](docs/migration-merge-checklist.md)
- [PM 回复模板](docs/pm-response-template.md)
