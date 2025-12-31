const fs = require('fs');
const path = require('path');

const migrationsDir = 'backend/src/migrations';
const files = fs.readdirSync(migrationsDir)
  .filter(f => f.endsWith('.ts'))
  .sort();

console.log('📊 Migration 健全性检查报告\n');
console.log('='.repeat(80) + '\n');

console.log(`✅ 总共 ${files.length} 个 Migration 文件\n`);

const migrations = [];
const issues = [];

files.forEach((file, index) => {
  const match = file.match(/^(\d+)-(.+)\.ts$/);
  if (!match) {
    issues.push(`❌ 文件名格式错误: ${file}`);
    return;
  }

  const [, timestamp, name] = match;
  const filePath = path.join(migrationsDir, file);
  const content = fs.readFileSync(filePath, 'utf-8');

  // 提取类名
  const classMatch = content.match(/export class (\w+)/);
  const className = classMatch ? classMatch[1] : null;

  // 检查是否有 up 和 down 方法
  const hasUp = content.includes('async up(');
  const hasDown = content.includes('async down(');

  const date = new Date(parseInt(timestamp));

  migrations.push({
    index: index + 1,
    file,
    timestamp,
    name,
    className,
    date: date.toLocaleString('zh-CN'),
    hasUp,
    hasDown,
    size: fs.statSync(filePath).size
  });

  // 检查问题
  if (!className) {
    issues.push(`❌ ${file}: 找不到类名`);
  }
  if (!hasUp) {
    issues.push(`❌ ${file}: 缺少 up 方法`);
  }
  if (!hasDown) {
    issues.push(`❌ ${file}: 缺少 down 方法`);
  }
});

// 显示 Migration 列表
console.log('📋 Migration 列表（按时间戳排序）:\n');
migrations.forEach(m => {
  const num = String(m.index).padStart(2, '0');
  console.log(`${num}. ${m.file}`);
  console.log(`    时间: ${m.date}`);
  console.log(`    类名: ${m.className}`);
  const upIcon = m.hasUp ? '✅' : '❌';
  const downIcon = m.hasDown ? '✅' : '❌';
  console.log(`    方法: up=${upIcon}, down=${downIcon}`);
  const sizeKB = (m.size / 1024).toFixed(1);
  console.log(`    大小: ${sizeKB} KB`);
  console.log('');
});

console.log('='.repeat(80) + '\n');

// 检查时间戳冲突
console.log('🔍 时间戳冲突检查:\n');
const timestamps = new Map();
migrations.forEach(m => {
  if (timestamps.has(m.timestamp)) {
    issues.push(`⚠️  时间戳冲突: ${m.timestamp}`);
    console.log(`❌ 冲突: ${timestamps.get(m.timestamp)} 和 ${m.file}`);
  } else {
    timestamps.set(m.timestamp, m.file);
  }
});
if (timestamps.size === migrations.length) {
  console.log('✅ 没有时间戳冲突\n');
}

console.log('='.repeat(80) + '\n');

// 显示问题
if (issues.length > 0) {
  console.log('⚠️  发现以下问题:\n');
  issues.forEach(issue => console.log(issue));
  console.log('');
} else {
  console.log('✅ 没有发现问题\n');
}

console.log('='.repeat(80) + '\n');

// 总结
console.log('📊 健全性总结:\n');
console.log(`  Migration 数量: ${migrations.length}`);
console.log(`  时间戳冲突: ${timestamps.size === migrations.length ? '无' : '有'}`);
console.log(`  缺少 up 方法: ${migrations.filter(m => !m.hasUp).length}`);
console.log(`  缺少 down 方法: ${migrations.filter(m => !m.hasDown).length}`);
console.log(`  总问题数: ${issues.length}`);
console.log('');

if (issues.length === 0) {
  console.log('🎉 你的 Migration 非常健全！可以安全推送。\n');
} else {
  console.log('⚠️  建议修复上述问题后再推送。\n');
}

// 生成详细的 Migration 演进历史
console.log('='.repeat(80) + '\n');
console.log('📜 Migration 演进历史:\n');

const groups = {
  '初始化': [],
  '积分系统': [],
  '协议系统': [],
  '支付系统': [],
  '订单优化': []
};

migrations.forEach(m => {
  if (m.file.includes('InitialSchema')) {
    groups['初始化'].push(m);
  } else if (m.file.includes('Points') || m.file.includes('AddPointsSystem')) {
    groups['积分系统'].push(m);
  } else if (m.file.includes('Agreement')) {
    groups['协议系统'].push(m);
  } else if (m.file.includes('Payment') || m.file.includes('Package')) {
    groups['支付系统'].push(m);
  } else if (m.file.includes('Order') || m.file.includes('Drop')) {
    groups['订单优化'].push(m);
  }
});

Object.entries(groups).forEach(([group, migs]) => {
  if (migs.length > 0) {
    console.log(`\n【${group}】`);
    migs.forEach(m => {
      console.log(`  - ${m.file}`);
      console.log(`    ${m.date}`);
    });
  }
});

console.log('\n');
