/**
 * 合并所有分支的 Migration 到 develop
 * 按时间戳排序，去重，生成最终的 Migration 列表
 */

const fs = require('fs');
const path = require('path');

const TEMP_DIR = './temp-migrations';
const TARGET_DIR = './backend/src/migrations';
const REPORT_FILE = './temp-migrations/analysis-report.json';

console.log('🔀 开始合并 Migration...\n');

// 读取分析报告
if (!fs.existsSync(REPORT_FILE)) {
  console.error('❌ 请先运行: node scripts/analyze-migrations.js');
  process.exit(1);
}

const report = JSON.parse(fs.readFileSync(REPORT_FILE, 'utf-8'));

// 检查是否有冲突
if (report.conflicts.length > 0) {
  console.error('❌ 仍有时间戳冲突，请先运行: node scripts/fix-migration-conflicts.js');
  console.error(`   冲突数量: ${report.conflicts.length}`);
  process.exit(1);
}

// 获取所有 Migration（已排序）
const migrations = report.migrations;

console.log(`📊 总共 ${migrations.length} 个 Migration\n`);

// 创建备份
const backupDir = `./temp-migrations/backup-${Date.now()}`;
if (fs.existsSync(TARGET_DIR)) {
  console.log('💾 备份当前 Migration...');
  fs.mkdirSync(backupDir, { recursive: true });
  fs.readdirSync(TARGET_DIR).forEach(file => {
    if (file.endsWith('.ts')) {
      fs.copyFileSync(
        path.join(TARGET_DIR, file),
        path.join(backupDir, file)
      );
    }
  });
  console.log(`   备份到: ${backupDir}\n`);
}

// 确保目标目录存在
fs.mkdirSync(TARGET_DIR, { recursive: true });

// 复制所有 Migration
console.log('📝 合并 Migration:\n');

const copied = [];
const skipped = [];

migrations.forEach((migration, index) => {
  const sourceFile = path.join(TEMP_DIR, migration.branch, migration.file);
  const targetFile = path.join(TARGET_DIR, migration.file);

  // 检查文件是否已存在
  if (fs.existsSync(targetFile)) {
    // 对比内容是否相同
    const sourceContent = fs.readFileSync(sourceFile, 'utf-8');
    const targetContent = fs.readFileSync(targetFile, 'utf-8');

    if (sourceContent === targetContent) {
      console.log(`${(index + 1).toString().padStart(2, '0')}. ⏭️  跳过 (已存在): ${migration.file}`);
      skipped.push(migration);
    } else {
      console.log(`${(index + 1).toString().padStart(2, '0')}. ⚠️  覆盖 (内容不同): ${migration.file}`);
      fs.copyFileSync(sourceFile, targetFile);
      copied.push(migration);
    }
  } else {
    console.log(`${(index + 1).toString().padStart(2, '0')}. ✅ 复制: ${migration.file} (来自 ${migration.branch})`);
    fs.copyFileSync(sourceFile, targetFile);
    copied.push(migration);
  }
});

console.log('\n' + '='.repeat(80) + '\n');
console.log('📊 合并统计:\n');
console.log(`  ✅ 新增/覆盖: ${copied.length} 个`);
console.log(`  ⏭️  跳过: ${skipped.length} 个`);
console.log(`  📁 总计: ${migrations.length} 个\n`);

// 生成合并报告
const mergeReport = {
  timestamp: new Date().toISOString(),
  totalMigrations: migrations.length,
  copied: copied.length,
  skipped: skipped.length,
  migrations: migrations.map(m => ({
    file: m.file,
    branch: m.branch,
    timestamp: m.timestamp,
    className: m.className
  }))
};

fs.writeFileSync(
  './temp-migrations/merge-report.json',
  JSON.stringify(mergeReport, null, 2)
);

console.log('📄 合并报告已保存到: ./temp-migrations/merge-report.json\n');

console.log('='.repeat(80) + '\n');
console.log('✅ Migration 合并完成！\n');
console.log('📝 下一步:\n');
console.log('1. 检查合并后的 Migration:');
console.log('   ls -la backend/src/migrations/\n');
console.log('2. 编译检查:');
console.log('   cd backend && npm run build\n');
console.log('3. 测试 Migration:');
console.log('   npm run migration:run\n');
console.log('4. 提交到 develop:');
console.log('   git add backend/src/migrations/');
console.log('   git commit -m "chore: 合并所有分支的 Migration"');
console.log('   git push origin develop\n');
