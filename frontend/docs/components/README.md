# 前端组件文档

## 积分系统组件

### InsufficientPointsModal（积分不足提示弹窗）

- **组件位置：** `src/components/InsufficientPointsModal.vue`
- **功能说明：** 当用户积分不足时显示的模态框,展示当前余额、所需积分和缺口,引导用户充值
- **使用场景：** 答题、AI 评估等消费积分功能前的验证提示
- **使用示例：**

```vue
<InsufficientPointsModal
  v-model:show="showModal"
  :current-balance="balance"
  :required-points="10"
  message="AI评估需要消耗 10 积分"
  @recharge="handleRecharge"
/>
```

- **Props 文档：** 见组件源码中的 TypeScript 接口定义（Props 接口）
- **Events 文档：** 见组件源码中的 TypeScript 类型定义（Emits 类型）
- **技术特点：**
  - 使用 Teleport 渲染到 body,避免 z-index 冲突
  - 自动计算积分缺口（computed）
  - 支持 v-model:show 双向绑定
  - 优雅的淡入淡出动画

## Composables（组合式函数）

### usePoints

- **文件位置：** `src/composables/usePoints.ts`
- **功能说明：** 积分管理相关的响应式状态和方法,提供积分查询、验证等功能
- **数据来源：** 调用 `src/api/points.ts` 中的 `getPointsAccount()` 接口
- **使用示例：**

```typescript
const { balance, loading, hasEnoughPoints, loadAccount } = usePoints()

// 加载积分
onMounted(() => {
  loadAccount()
})

// 检查积分是否足够
if (!hasEnoughPoints(10)) {
  showInsufficientModal.value = true
}
```

- **导出内容：**
  - `account` - 积分账户完整信息
  - `loading` - 加载状态
  - `error` - 错误信息
  - `balance` - 当前积分余额（computed）
  - `totalEarned` - 累计获得（computed）
  - `totalSpent` - 累计消费（computed）
  - `loadAccount()` - 加载积分账户
  - `hasEnoughPoints(required)` - 检查积分是否足够
  - `refreshAccount()` - 刷新积分数据

- **类型定义：** 见文件中的 `PointsAccount` 类型（来自 `@/types/api`）
- **错误处理：** 内置 try-catch,错误信息存储在 `error` ref 中

## 文档维护说明

- 本文档遵循"文档即代码"原则
- Props/Events/Slots 详细说明请查看组件源码中的 JSDoc 注释
- 更新组件时请同步更新本文档的功能说明和使用示例
- 严禁使用 TypeDoc 等自动生成工具
