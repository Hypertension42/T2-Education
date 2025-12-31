/**
 * 分析所有分支的 Migration 文件
 * 检测时间戳冲突、重复文件、缺失的 Migration
 */

const fs = require('fs');
const path = require('path');

const TEMP_DIR = './temp-migrations';
const MIGRATIONS_DIR = './backend/src/migrations';

console.log('🔍 开始分析 Migration 文件...\n');

// 1. 读取所有分支的 Migration
const branches = fs.readdirSync(TEMP_DIR).filter(f => {
  return fs.statSync(path.join(TEMP_DIR, f)).isDirectory();
});

console.log(`📋 找到 ${branches.length} 个分支:\n`);

const allMigrations = new Map(); // timestamp -> { file, branch, className }
const conflicts = []; // 时间戳冲突
const duplicates = []; // 重复的 Migration

branches.forEach(branch => {
  const branchDir = path.join(TEMP_DIR, branch);
  const files = fs.readdirSync(branchDir).filter(f => f.endsWith('.ts'));

  console.log(`🌿 ${branch}: ${files.length} 个 Migration`);

  files.forEach(file => {
    // 提取时间戳
    const match = file.match(/^(\d+)-(.+)\.ts$/);
    if (!match) {
      console.log(`  ⚠️  无效的文件名格式: ${file}`);
      return;
    }

    const [, timestamp, name] = match;

    // 读取文件内容获取类名
    const content = fs.readFileSync(path.join(branchDir, file), 'utf-8');
    const classMatch = content.match(/export class (\w+)/);
    const className = classMatch ? classMatch[1] : 'Unknown';

    // 检查时间戳冲突
    if (allMigrations.has(timestamp)) {
      const existing = allMigrations.get(timestamp);
      if (existing.file !== file) {
        conflicts.push({
          timestamp,
          file1: { file: existing.file, branch: existing.branch },
          file2: { file, branch }
        });
      } else {
        duplicates.push({
          file,
          branches: [existing.branch, branch]
        });
      }
    } else {
      allMigrations.set(timestamp, { file, branch, className, timestamp });
    }
  });
});

console.log('\n' + '='.repeat(80) + '\n');

// 2. 显示时间戳冲突
if (conflicts.length > 0) {
  console.log('🔴 发现时间戳冲突:\n');
  conflicts.forEach(({ timestamp, file1, file2 }) => {
    console.log(`  时间戳: ${timestamp}`);
    console.log(`    - ${file1.branch}: ${file1.file}`);
    console.log(`    - ${file2.branch}: ${file2.file}`);
    console.log('');
  });
} else {
  console.log('✅ 没有时间戳冲突\n');
}

// 3. 显示重复的 Migration
if (duplicates.length > 0) {
  console.log('🟡 发现重复的 Migration:\n');
  duplicates.forEach(({ file, branches }) => {
    console.log(`  ${file}`);
    console.log(`    出现在: ${branches.join(', ')}`);
    console.log('');
  });
} else {
  console.log('✅ 没有重复的 Migration\n');
}

// 4. 按时间戳排序显示所有 Migration
console.log('='.repeat(80) + '\n');
console.log('📊 所有 Migration (按时间戳排序):\n');

const sortedMigrations = Array.from(allMigrations.values()).sort((a, b) => {
  return parseInt(a.timestamp) - parseInt(b.timestamp);
});

sortedMigrations.forEach((migration, index) => {
  const date = new Date(parseInt(migration.timestamp));
  console.log(`${(index + 1).toString().padStart(2, '0')}. [${migration.branch.padEnd(25)}] ${migration.file}`);
  console.log(`    时间: ${date.toLocaleString('zh-CN')}`);
  console.log(`    类名: ${migration.className}`);
  console.log('');
});

// 5. 对比当前 develop 分支的 Migration
console.log('='.repeat(80) + '\n');
console.log('🔍 对比当前 develop 分支:\n');

if (fs.existsSync(MIGRATIONS_DIR)) {
  const currentFiles = fs.readdirSync(MIGRATIONS_DIR).filter(f => f.endsWith('.ts'));
  const currentTimestamps = new Set(
    currentFiles.map(f => f.match(/^(\d+)-/)?.[1]).filter(Boolean)
  );

  console.log(`当前 develop 有 ${currentFiles.length} 个 Migration\n`);

  // 找出新增的 Migration
  const newMigrations = sortedMigrations.filter(m => !currentTimestamps.has(m.timestamp));

  if (newMigrations.length > 0) {
    console.log(`🆕 需要添加 ${newMigrations.length} 个新 Migration:\n`);
    newMigrations.forEach(m => {
      console.log(`  - ${m.file} (来自 ${m.branch})`);
    });
  } else {
    console.log('✅ 没有新的 Migration 需要添加');
  }
} else {
  console.log('⚠️  当前没有 migrations 目录');
}

// 6. 生成建议
console.log('\n' + '='.repeat(80) + '\n');
console.log('💡 建议:\n');

if (conflicts.length > 0) {
  console.log('🔴 必须解决时间戳冲突:');
  console.log('   运行: node scripts/fix-migration-conflicts.js\n');
}

if (duplicates.length > 0) {
  console.log('🟡 建议去重:');
  console.log('   相同的 Migration 只保留一份\n');
}

console.log('📝 下一步:');
console.log('   1. 如果有冲突，运行: node scripts/fix-migration-conflicts.js');
console.log('   2. 合并所有 Migration: node scripts/merge-migrations.js');
console.log('   3. 验证 Migration: npm run migration:run');
console.log('');

// 7. 生成统计报告
const stats = {
  totalBranches: branches.length,
  totalMigrations: allMigrations.size,
  conflicts: conflicts.length,
  duplicates: duplicates.length,
  timestamp: new Date().toISOString()
};

fs.writeFileSync(
  './temp-migrations/analysis-report.json',
  JSON.stringify({ stats, migrations: sortedMigrations, conflicts, duplicates }, null, 2)
);

console.log('📄 详细报告已保存到: ./temp-migrations/analysis-report.json\n');
