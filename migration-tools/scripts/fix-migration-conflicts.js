/**
 * 修复 Migration 时间戳冲突
 * 自动为冲突的 Migration 重新分配时间戳
 */

const fs = require('fs');
const path = require('path');

const REPORT_FILE = './temp-migrations/analysis-report.json';

console.log('🔧 开始修复 Migration 时间戳冲突...\n');

// 读取分析报告
if (!fs.existsSync(REPORT_FILE)) {
  console.error('❌ 请先运行: node scripts/analyze-migrations.js');
  process.exit(1);
}

const report = JSON.parse(fs.readFileSync(REPORT_FILE, 'utf-8'));
const { conflicts, migrations } = report;

if (conflicts.length === 0) {
  console.log('✅ 没有时间戳冲突，无需修复\n');
  process.exit(0);
}

console.log(`🔍 发现 ${conflicts.length} 个时间戳冲突\n`);

// 获取最大时间戳
const maxTimestamp = Math.max(...migrations.map(m => parseInt(m.timestamp)));
let nextTimestamp = maxTimestamp + 1000; // 从最大时间戳 + 1秒开始

const fixes = [];

conflicts.forEach((conflict, index) => {
  console.log(`\n处理冲突 ${index + 1}/${conflicts.length}:`);
  console.log(`  时间戳: ${conflict.timestamp}`);
  console.log(`  文件1: ${conflict.file1.file} (${conflict.file1.branch})`);
  console.log(`  文件2: ${conflict.file2.file} (${conflict.file2.branch})`);

  // 为第二个文件分配新时间戳
  const oldFile = conflict.file2.file;
  const oldTimestamp = conflict.timestamp;
  const newTimestamp = nextTimestamp.toString();

  // 提取文件名部分（去掉时间戳）
  const namePart = oldFile.replace(/^\d+-/, '');
  const newFile = `${newTimestamp}-${namePart}`;

  console.log(`  ✅ 将 ${conflict.file2.branch} 的文件重命名为:`);
  console.log(`     ${newFile}`);

  fixes.push({
    branch: conflict.file2.branch,
    oldFile,
    newFile,
    oldTimestamp,
    newTimestamp
  });

  nextTimestamp += 1000; // 每次增加1秒
});

// 保存修复方案
const fixPlan = {
  timestamp: new Date().toISOString(),
  fixes,
  instructions: [
    '请按照以下步骤手动修复:',
    '',
    ...fixes.map((fix, i) => [
      `${i + 1}. 分支: ${fix.branch}`,
      `   cd temp-migrations/${fix.branch}`,
      `   mv ${fix.oldFile} ${fix.newFile}`,
      `   # 修改文件内的类名: ${fix.oldTimestamp} -> ${fix.newTimestamp}`,
      ''
    ]).flat()
  ]
};

fs.writeFileSync(
  './temp-migrations/fix-plan.json',
  JSON.stringify(fixPlan, null, 2)
);

console.log('\n' + '='.repeat(80) + '\n');
console.log('📋 修复方案已生成: ./temp-migrations/fix-plan.json\n');
console.log('📝 修复步骤:\n');

fixes.forEach((fix, i) => {
  console.log(`${i + 1}. 分支: ${fix.branch}`);
  console.log(`   文件: ${fix.oldFile} -> ${fix.newFile}`);
  console.log('');
});

console.log('⚠️  注意: 需要手动执行以下操作:\n');
console.log('1. 通知对应分支的开发者');
console.log('2. 让他们重命名 Migration 文件');
console.log('3. 修改文件内的类名（时间戳部分）');
console.log('4. 重新提交到各自的分支');
console.log('');
