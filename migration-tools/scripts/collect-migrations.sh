#!/bin/bash

# 收集所有分支的 Migration 脚本
# 用法: ./scripts/collect-migrations.sh

set -e

echo "🔍 开始收集所有分支的 Migration..."

# 创建临时目录
TEMP_DIR="./temp-migrations"
mkdir -p "$TEMP_DIR"

# 获取当前分支
CURRENT_BRANCH=$(git branch --show-current)
echo "📍 当前分支: $CURRENT_BRANCH"

# 获取所有远程分支
echo ""
echo "📋 获取所有远程分支..."
git fetch --all

# 获取所有 feature 分支
BRANCHES=$(git branch -r | grep -E 'origin/feature/' | sed 's/origin\///')

echo ""
echo "🌿 找到以下 feature 分支:"
echo "$BRANCHES"

# 遍历每个分支，收集 Migration
for BRANCH in $BRANCHES; do
    echo ""
    echo "🔄 处理分支: $BRANCH"

    # 创建分支专属目录
    BRANCH_DIR="$TEMP_DIR/${BRANCH//\//-}"
    mkdir -p "$BRANCH_DIR"

    # 切换到该分支
    git checkout "$BRANCH" 2>/dev/null || {
        echo "⚠️  无法切换到分支 $BRANCH，跳过"
        continue
    }

    # 复制 Migration 文件
    if [ -d "backend/src/migrations" ]; then
        cp backend/src/migrations/*.ts "$BRANCH_DIR/" 2>/dev/null || echo "  ℹ️  该分支没有 Migration"
        echo "  ✅ 已复制 Migration 到 $BRANCH_DIR"
    else
        echo "  ⚠️  该分支没有 migrations 目录"
    fi
done

# 切回原分支
echo ""
echo "🔙 切回原分支: $CURRENT_BRANCH"
git checkout "$CURRENT_BRANCH"

echo ""
echo "✅ Migration 收集完成！"
echo "📁 所有 Migration 已保存到: $TEMP_DIR"
echo ""
echo "下一步："
echo "1. 查看收集的 Migration: ls -la $TEMP_DIR/*/"
echo "2. 运行分析脚本: node scripts/analyze-migrations.js"
