# 前端页面文档

## 积分系统相关页面

### 积分中心（/points）

- **页面位置：** `src/views/PointsCenterView.vue`
- **路由路径：** `/points`
- **权限要求：** 需要登录（`requiresAuth: true`）
- **主要功能：**
  - 展示当前积分余额（紫色渐变卡片）
  - 展示累计获得和累计消费统计
  - 展示积分交易历史记录（带分页）
  - 刷新积分数据
- **使用组件：** 无（独立页面）
- **数据来源：**
  - 积分账户：`GET /api/points/account`
  - 交易记录：`GET /api/points/transactions?page=1&limit=10`
- **技术特点：**
  - 使用 `usePoints` composable 管理状态
  - 友好的时间格式化（formatTime 函数）
  - 基于类型的交易图标和颜色
  - 分页加载交易记录

### 首页（/）

- **页面位置：** `src/views/HomeView.vue`
- **路由路径：** `/`
- **权限要求：** 需要登录
- **新增功能（积分相关）：**
  - 顶部导航栏显示积分余额按钮
  - "积分管理"功能卡片
  - 点击跳转到积分中心页面
- **使用组件：**
  - 来自 `lucide-vue-next` 的图标组件
- **数据来源：**
  - 用户信息：`useUserStore`
  - 积分余额：`usePoints` composable
- **技术特点：**
  - 页面加载时自动获取积分数据
  - 积分按钮带渐变样式和悬浮效果

### 积分使用示例（/example-usage - 仅用于演示）

- **页面位置：** `src/views/ExampleUsageView.vue`
- **功能说明：** 演示如何在业务功能中集成积分系统
- **演示场景：**
  - 答题功能（消耗 1 积分）
  - AI 评估（消耗 10 积分）
  - 积分不足提示弹窗
- **使用组件：**
  - `InsufficientPointsModal` - 积分不足提示弹窗
- **技术亮点：**
  - 使用 `hasEnoughPoints()` 验证积分
  - 动态显示所需积分和缺口
  - 完整的用户交互流程

## 路由配置

相关路由配置位于 `src/router/index.ts`:

```typescript
{
  path: '/points',
  name: 'points',
  component: () => import('@/views/PointsCenterView.vue'),
  meta: { requiresAuth: true }
}
```

## 文档维护说明

- 本文档遵循"文档即代码"原则
- 页面功能详细实现请查看页面源码
- 更新页面时请同步更新本文档的功能说明和接口调用信息
