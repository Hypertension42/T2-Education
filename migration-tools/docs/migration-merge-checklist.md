# Migration 合并执行清单

## ✅ 执行前检查

- [ ] 确认所有队员已将代码推送到远程仓库
- [ ] 确认你有权限访问所有 feature 分支
- [ ] 备份当前数据库（如有重要数据）
- [ ] 通知团队成员暂停提交新的 Migration

---

## 🚀 执行步骤（约 15-30 分钟）

### 第一步：收集 Migration（5 分钟）

```bash
# 1. 给脚本添加执行权限
chmod +x scripts/collect-migrations.sh

# 2. 收集所有分支的 Migration
./scripts/collect-migrations.sh
```

**检查点**:
- [ ] `temp-migrations/` 目录已创建
- [ ] 每个分支都有对应的子目录
- [ ] 所有 Migration 文件已复制

---

### 第二步：分析冲突（2 分钟）

```bash
node scripts/analyze-migrations.js
```

**检查点**:
- [ ] 查看是否有时间戳冲突
- [ ] 查看是否有重复的 Migration
- [ ] 记录需要修复的冲突数量

**如果没有冲突** → 跳到第四步
**如果有冲突** → 继续第三步

---

### 第三步：修复冲突（10-20 分钟）

```bash
node scripts/fix-migration-conflicts.js
```

**查看修复方案**:
```bash
cat temp-migrations/fix-plan.json
```

**选择修复方式**:

#### 方式 A：通知队员修改（推荐）

1. 将 `fix-plan.json` 发给对应的队员
2. 让他们在各自分支上重命名文件和修改类名
3. 等待队员推送修改
4. 重新执行第一步和第二步

#### 方式 B：你直接修改（快速）

对每个冲突的分支执行：

```bash
# 切换到队员的分支
git checkout feature-xxx

# 重命名文件（根据 fix-plan.json）
cd backend/src/migrations
mv {旧文件名} {新文件名}

# 修改类名（使用 sed 或手动编辑）
sed -i '' 's/{旧类名}/{新类名}/g' {新文件名}

# 提交修改
git add .
git commit -m "fix: 修复 Migration 时间戳冲突"
git push

# 切回 develop
git checkout develop
```

**检查点**:
- [ ] 所有冲突已修复
- [ ] 重新运行分析脚本确认无冲突

---

### 第四步：合并 Migration（3 分钟）

```bash
node scripts/merge-migrations.js
```

**检查点**:
- [ ] 查看合并统计（新增/跳过数量）
- [ ] 检查 `backend/src/migrations/` 目录
- [ ] 确认所有 Migration 文件已复制

---

### 第五步：验证编译（2 分钟）

```bash
cd backend
npm run build
```

**检查点**:
- [ ] 编译成功，0 errors
- [ ] 没有 TypeScript 类型错误

**如果编译失败**:
- 检查 Migration 文件的类名是否与文件名匹配
- 检查是否有语法错误

---

### 第六步：测试 Migration（5 分钟）

```bash
# 备份当前数据库（可选）
pg_dump -U postgres t2_education > backup-$(date +%Y%m%d-%H%M%S).sql

# 删除数据库并重建
psql -U postgres -c "DROP DATABASE IF EXISTS t2_education;"
psql -U postgres -c "CREATE DATABASE t2_education;"

# 运行所有 Migration
npm run migration:run
```

**检查点**:
- [ ] 所有 Migration 执行成功
- [ ] 没有 SQL 错误
- [ ] 数据库表结构正确

**验证数据库**:
```bash
psql -U postgres -d t2_education -c "\dt"
psql -U postgres -d t2_education -c "SELECT * FROM migrations ORDER BY timestamp;"
```

---

### 第七步：提交到 develop（2 分钟）

```bash
git add backend/src/migrations/
git commit -m "chore: 合并所有分支的 Migration

- 收集了 X 个分支的 Migration
- 解决了 Y 个时间戳冲突
- 新增 Z 个 Migration 文件
- 所有 Migration 已测试通过"

git push origin develop
```

**检查点**:
- [ ] 代码已推送到远程 develop 分支
- [ ] CI/CD 构建通过（如有）

---

## 📢 通知团队成员

### 发送通知

**标题**: 📢 数据库 Migration 已统一到 develop 分支

**内容**:

```
各位队员好，

数据库 Migration 已经统一合并到 develop 分支，请按以下步骤同步：

【必须执行】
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

⚠️ 重要提示：
- 此操作会清空本地数据库，请提前备份重要数据
- 如遇到问题，请及时联系我
- 后续创建 Migration 请使用当前时间戳避免冲突

合并统计：
- 总共合并了 X 个 Migration
- 来自 Y 个分支
- 解决了 Z 个冲突

详细文档：docs/migration-merge-guide.md
```

**检查点**:
- [ ] 通知已发送到团队群
- [ ] 等待队员反馈同步结果

---

## 🔍 验证队员同步

### 让队员执行验证命令

```bash
# 1. 检查 Migration 文件数量
ls -la backend/src/migrations/ | wc -l

# 2. 检查数据库表数量
psql -U postgres -d t2_education -c "\dt" | wc -l

# 3. 检查 Migration 执行记录
psql -U postgres -d t2_education -c "SELECT COUNT(*) FROM migrations;"
```

**检查点**:
- [ ] 所有队员的 Migration 文件数量一致
- [ ] 所有队员的数据库表数量一致
- [ ] 所有队员的 Migration 执行记录一致

---

## 📊 完成后清理

```bash
# 删除临时文件（可选，建议保留一段时间）
rm -rf temp-migrations/

# 或者归档
mv temp-migrations/ temp-migrations-backup-$(date +%Y%m%d)/
```

**检查点**:
- [ ] 临时文件已清理或归档
- [ ] 所有队员已同步完成
- [ ] 项目可以正常开发

---

## ⚠️ 应急处理

### 如果队员同步失败

1. **检查错误信息**
   ```bash
   npm run migration:run 2>&1 | tee migration-error.log
   ```

2. **常见问题**:
   - Migration 执行顺序错误 → 删除数据库重新运行
   - SQL 语法错误 → 检查 Migration 文件
   - 权限问题 → 检查数据库用户权限

3. **回滚方案**:
   ```bash
   # 恢复备份
   psql -U postgres -d t2_education < backup.sql

   # 或者回滚到之前的 commit
   git checkout {之前的commit}
   npm run migration:run
   ```

---

## 📈 后续改进

- [ ] 建立 Migration 命名规范
- [ ] 添加 Git Hook 检查时间戳冲突
- [ ] 添加 CI/CD 自动测试 Migration
- [ ] 定期（每周）同步 develop 分支

---

**执行人**: ___________
**执行日期**: ___________
**完成时间**: ___________
**遇到的问题**: ___________
**解决方案**: ___________
