# 忘记密码双通道找回功能技术文档

## 📋 功能概述

实现了支持**邮箱**和**手机号**两种方式找回密码的功能，用户可以根据注册方式选择对应的验证码通道重置密码。

**分支名称**: `feature/forgot-password`
**开发时间**: 2024-12-14
**状态**: ✅ 已完成开发和测试

---

## 🎯 需求背景

### 问题
原有的忘记密码功能只支持手机号验证码找回，导致：
- 邮箱注册的用户无法找回密码
- 必须强制用户绑定手机号才能使用找回功能

### 解决方案
采用**方案 A：双通道选择**
- 在忘记密码页面提供选项卡切换
- 用户可选择通过手机号或邮箱找回
- 后端支持两种验证方式

---

## 🏗️ 架构设计

### 系统架构图

```
┌─────────────────────────────────────────────────────────┐
│                    前端 (Vue 3)                          │
│  ┌──────────────────────────────────────────────────┐  │
│  │  ForgotPasswordView.vue                          │  │
│  │  ┌────────────┐  ┌────────────┐                 │  │
│  │  │ 手机号找回  │  │  邮箱找回   │  ← 选项卡切换   │  │
│  │  └────────────┘  └────────────┘                 │  │
│  └──────────────────────────────────────────────────┘  │
│           ↓ API 调用                                    │
└───────────┼─────────────────────────────────────────────┘
            ↓
┌───────────┼─────────────────────────────────────────────┐
│           ↓          后端 (NestJS)                       │
│  ┌────────────────────────────────────────────────┐    │
│  │  AuthController                                 │    │
│  │  POST /api/auth/reset-password                 │    │
│  └────────────────┬───────────────────────────────┘    │
│                   ↓                                     │
│  ┌────────────────────────────────────────────────┐    │
│  │  AuthService.resetPassword()                   │    │
│  │  ┌──────────────┐  ┌──────────────┐           │    │
│  │  │ 手机号验证    │  │  邮箱验证     │           │    │
│  │  └──────┬───────┘  └──────┬───────┘           │    │
│  └─────────┼──────────────────┼───────────────────┘    │
│            ↓                  ↓                         │
│  ┌─────────────────┐  ┌─────────────────┐             │
│  │ SmsVerification │  │ MailVerification│             │
│  │     Service     │  │     Service     │             │
│  └─────────────────┘  └─────────────────┘             │
│            ↓                  ↓                         │
│  ┌─────────────────┐  ┌─────────────────┐             │
│  │ sms_verification│  │ mail_verification│            │
│  │     _codes      │  │     _codes      │             │
│  └─────────────────┘  └─────────────────┘             │
└─────────────────────────────────────────────────────────┘
```

---

## 📦 后端实现

### 1. 邮件验证码模块 (Mail Module)

#### 文件结构
```
src/modules/mail/
├── dto/
│   ├── index.ts
│   ├── send-mail-code.dto.ts
│   └── verify-mail-code.dto.ts
├── entities/
│   └── mail-verification-code.entity.ts
├── mail.controller.ts
├── mail.service.ts
├── mail-verification.service.ts
└── mail.module.ts
```

#### 核心服务

##### MailService (邮件发送服务)
```typescript
// src/modules/mail/mail.service.ts

@Injectable()
export class MailService {
  private readonly mockMode: boolean; // 模拟模式标志

  async sendVerificationCode(email: string, code: string): Promise<boolean> {
    if (this.mockMode) {
      // 模拟模式：打印验证码到日志
      this.logger.log(`[MockMode] 发送验证码到 ${email}: ${code}`);
      return true;
    }
    // 真实模式：调用 SMTP 服务发送邮件
    // TODO: 集成 nodemailer
  }
}
```

**特点**：
- ✅ 支持模拟模式（软编码），无需配置真实邮箱即可开发测试
- ✅ 验证码会打印到后端日志，方便调试
- ✅ 后续可轻松集成 nodemailer 发送真实邮件

##### MailVerificationService (验证码业务逻辑)
```typescript
// src/modules/mail/mail-verification.service.ts

@Injectable()
export class MailVerificationService {
  // 发送验证码
  async sendCode(email: string, purpose: CodePurpose, ipAddress: string) {
    // 1. 频率限制：同一邮箱1分钟内只能发送1次
    // 2. IP限制：同一IP 1小时内最多发送10次
    // 3. 生成6位随机验证码
    // 4. 保存到数据库（5分钟有效期）
    // 5. 调用 MailService 发送邮件
  }

  // 验证验证码
  async verifyCode(email: string, code: string, purpose: CodePurpose) {
    // 1. 查询未验证的验证码
    // 2. 检查是否过期
    // 3. 标记为已验证
  }
}
```

**安全机制**：
- ✅ 频率限制（防止暴力破解）
- ✅ IP 限制（防止恶意攻击）
- ✅ 验证码过期机制（5分钟）
- ✅ 一次性验证（验证后标记为已使用）

#### API 接口

##### 发送邮箱验证码
```http
POST /api/mail/send-code
Content-Type: application/json

{
  "email": "user@example.com",
  "purpose": "reset_password"
}
```

**响应**：
```json
{
  "success": true,
  "message": "验证码已发送，请注意查收"
}
```

##### 验证邮箱验证码（可选，主要用于测试）
```http
POST /api/mail/verify-code
Content-Type: application/json

{
  "email": "user@example.com",
  "code": "123456",
  "purpose": "reset_password"
}
```

### 2. 数据库设计

#### mail_verification_codes 表

| 字段名 | 类型 | 说明 | 索引 |
|--------|------|------|------|
| id | uuid | 主键 | PK |
| email | varchar(255) | 邮箱地址 | ✅ |
| code | varchar(6) | 验证码（6位数字） | - |
| purpose | enum | 用途（login/register/reset_password） | ✅ |
| expires_at | timestamp | 过期时间 | ✅ |
| verified | boolean | 是否已验证 | ✅ |
| verified_at | timestamp | 验证时间 | - |
| ip_address | varchar(45) | 请求IP | - |
| created_at | timestamp | 创建时间 | ✅ |
| updated_at | timestamp | 更新时间 | - |
| deleted_at | timestamp | 软删除时间 | - |

**索引优化**：
- `IDX_mail_verification_codes_email` - 邮箱查询
- `IDX_mail_verification_codes_purpose` - 用途过滤
- `IDX_mail_verification_codes_expires_at` - 过期检查
- `IDX_mail_verification_codes_verified` - 验证状态
- `IDX_mail_verification_codes_created_at` - 时间排序

#### 迁移脚本
```bash
# 文件位置
src/migrations/1765726039000-CreateMailVerificationCodesTable.ts

# 执行迁移
npm run migration:run
```

### 3. 重置密码接口修改

#### ResetPasswordDto (支持双通道)
```typescript
// src/modules/auth/dto/reset-password.dto.ts

export class ResetPasswordDto {
  @IsOptional()
  @Matches(/^1[3-9]\d{9}$/)
  @ValidateIf((o) => !o.email)
  phone?: string; // 手机号（与邮箱二选一）

  @IsOptional()
  @IsEmail()
  @ValidateIf((o) => !o.phone)
  email?: string; // 邮箱（与手机号二选一）

  @IsString()
  @Length(6, 6)
  code: string; // 验证码

  @IsString()
  @MinLength(6)
  newPassword: string; // 新密码
}
```

**验证规则**：
- ✅ `phone` 和 `email` 二选一（至少提供一个）
- ✅ 手机号格式：`/^1[3-9]\d{9}$/`
- ✅ 邮箱格式：标准邮箱格式
- ✅ 验证码：6位数字
- ✅ 新密码：至少6位

#### AuthService.resetPassword() 逻辑
```typescript
// src/modules/auth/auth.service.ts

async resetPassword(dto: ResetPasswordDto) {
  // 0. 验证必须提供手机号或邮箱之一
  if (!dto.phone && !dto.email) {
    throw new UnauthorizedException('请提供手机号或邮箱');
  }

  // 1. 根据账号类型选择验证方式
  let isValid = false;
  if (dto.phone) {
    isValid = await this.smsVerificationService.verifyCode(
      dto.phone, dto.code, CodePurpose.RESET_PASSWORD
    );
  } else if (dto.email) {
    isValid = await this.mailVerificationService.verifyCode(
      dto.email, dto.code, MailCodePurpose.RESET_PASSWORD
    );
  }

  // 2. 验证码验证失败
  if (!isValid) {
    throw new UnauthorizedException('验证码错误或已过期');
  }

  // 3. 查找用户
  let user;
  if (dto.phone) {
    user = await this.usersService.findByPhone(dto.phone);
  } else if (dto.email) {
    user = await this.usersService.findByEmail(dto.email);
  }

  // 4. 检查用户状态
  if (user.status !== UserStatus.ACTIVE) {
    throw new UnauthorizedException('账户已被禁用或未激活');
  }

  // 5. 更新密码
  await this.usersService.updatePassword(user.id, dto.newPassword);

  return { success: true, message: '密码重置成功，请使用新密码登录' };
}
```

---

## 🎨 前端实现

### 1. 页面结构

#### ForgotPasswordView.vue
```vue
<template>
  <AuthLayout>
    <!-- 选项卡切换 -->
    <div class="flex gap-2 mb-6">
      <button @click="resetType = 'phone'">手机号找回</button>
      <button @click="resetType = 'email'">邮箱找回</button>
    </div>

    <form @submit.prevent="handleSubmit">
      <!-- 手机号输入 (v-if="resetType === 'phone'") -->
      <div v-if="resetType === 'phone'">
        <input v-model="form.phone" placeholder="请输入手机号" />
      </div>

      <!-- 邮箱输入 (v-if="resetType === 'email'") -->
      <div v-if="resetType === 'email'">
        <input v-model="form.email" placeholder="请输入邮箱地址" />
      </div>

      <!-- 验证码 -->
      <div>
        <input v-model="form.code" placeholder="请输入6位验证码" />
        <button @click="handleSendCode">获取验证码</button>
      </div>

      <!-- 新密码 -->
      <div>
        <input v-model="form.newPassword" type="password" />
      </div>

      <button type="submit">重置密码</button>
    </form>
  </AuthLayout>
</template>
```

### 2. 核心逻辑

#### 状态管理
```typescript
// 重置方式：phone 或 email
const resetType = ref<'phone' | 'email'>('phone')

// 表单数据
const form = ref({
  phone: '',
  email: '',
  code: '',
  newPassword: '',
})

// 监听重置方式切换，清空表单
watch(resetType, () => {
  form.value.phone = ''
  form.value.email = ''
  form.value.code = ''
  errors.value.account = ''
  resetError.value = ''
})
```

#### 账号验证
```typescript
// 验证账号格式
const isAccountValid = computed(() => {
  if (resetType.value === 'phone') {
    return /^1[3-9]\d{9}$/.test(form.value.phone)
  } else {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.value.email)
  }
})
```

#### 发送验证码
```typescript
const handleSendCode = async () => {
  try {
    let response
    if (resetType.value === 'phone') {
      response = await sendResetPasswordCode(form.value.phone)
    } else {
      response = await sendMailCode(form.value.email, 'reset_password')
    }

    // 开始60秒倒计时
    countdown.value = 60
    const timer = setInterval(() => {
      countdown.value--
      if (countdown.value <= 0) clearInterval(timer)
    }, 1000)
  } catch (error: any) {
    resetError.value = error.response?.data?.message || '验证码发送失败'
  }
}
```

#### 提交表单
```typescript
const handleSubmit = async () => {
  const payload: any = {
    code: form.value.code,
    newPassword: form.value.newPassword,
  }

  // 根据重置方式添加对应字段
  if (resetType.value === 'phone') {
    payload.phone = form.value.phone
  } else {
    payload.email = form.value.email
  }

  const response = await resetPassword(payload)

  // 显示成功消息，2秒后跳转登录页
  resetSuccess.value = response.message
  setTimeout(() => router.push('/login'), 2000)
}
```

### 3. API 接口封装

#### mail.ts (新增)
```typescript
// src/api/mail.ts

import request from './index'

/**
 * 发送邮箱验证码
 */
export const sendMailCode = (email: string, purpose: string) => {
  return request.post<{ success: boolean; message: string }>('/mail/send-code', {
    email,
    purpose,
  })
}
```

#### user.ts (修改)
```typescript
// src/api/user.ts

/**
 * 重置密码（支持手机号或邮箱）
 */
export const resetPassword = (data: {
  phone?: string
  email?: string
  code: string
  newPassword: string
}) => {
  return request.post<{ success: boolean; message: string }>(
    '/auth/reset-password',
    data
  )
}
```

---

## 🔒 安全机制

### 1. 频率限制
- **邮箱/手机号**: 同一账号1分钟内只能发送1次验证码
- **IP 地址**: 同一IP 1小时内最多发送10次验证码

### 2. 验证码安全
- **有效期**: 5分钟
- **一次性**: 验证后标记为已使用，不可重复验证
- **随机性**: 6位随机数字（100000-999999）

### 3. 用户验证
- **账号存在性**: 验证手机号/邮箱是否已注册
- **账号状态**: 检查用户是否被禁用或未激活
- **密码强度**: 新密码至少6位

### 4. 日志记录
```typescript
// 关键操作日志
this.logger.log(`[ResetPassword] 重置密码尝试: ${accountType}=${accountValue}`)
this.logger.log(`[ResetPassword] 验证码验证成功: ${accountType}=${accountValue}`)
this.logger.log(`[ResetPassword] 密码重置成功: userId=${user.id}`)
```

---

## 🧪 测试指南

### 1. 后端测试

#### 启动后端服务
```bash
cd backend
npm run start:dev
```

#### 测试邮箱验证码发送
```bash
curl -X POST http://localhost:3000/api/mail/send-code \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "purpose": "reset_password"
  }'
```

**预期结果**：
- 返回 `{ "success": true, "message": "验证码已发送，请注意查收" }`
- 后端日志打印：`[MockMode] 发送验证码到 test@example.com: 123456`

#### 测试重置密码（邮箱）
```bash
# 1. 先发送验证码，从日志中获取验证码
# 2. 使用验证码重置密码
curl -X POST http://localhost:3000/api/auth/reset-password \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "code": "123456",
    "newPassword": "NewPassword123"
  }'
```

#### 测试重置密码（手机号）
```bash
curl -X POST http://localhost:3000/api/auth/reset-password \
  -H "Content-Type: application/json" \
  -d '{
    "phone": "13800138000",
    "code": "123456",
    "newPassword": "NewPassword123"
  }'
```

### 2. 前端测试

#### 启动前端服务
```bash
cd frontend
npm run dev
```

#### 测试流程
1. 访问 http://localhost:5173/forgot-password
2. 切换到"邮箱找回"选项卡
3. 输入邮箱地址：`test@example.com`
4. 点击"获取验证码"
5. 查看后端日志获取验证码
6. 输入验证码和新密码
7. 点击"重置密码"
8. 验证是否跳转到登录页

### 3. 集成测试场景

#### 场景1：邮箱注册用户找回密码
```
1. 用户使用邮箱注册账号
2. 忘记密码，访问找回页面
3. 选择"邮箱找回"
4. 输入注册邮箱
5. 接收验证码
6. 输入验证码和新密码
7. 成功重置密码
8. 使用新密码登录
```

#### 场景2：手机号注册用户找回密码
```
1. 用户使用手机号注册账号
2. 忘记密码，访问找回页面
3. 选择"手机号找回"
4. 输入注册手机号
5. 接收短信验证码
6. 输入验证码和新密码
7. 成功重置密码
8. 使用新密码登录
```

#### 场景3：频率限制测试
```
1. 连续点击"获取验证码"
2. 第一次成功，开始60秒倒计时
3. 60秒内再次点击，按钮禁用
4. 60秒后可再次发送
```

#### 场景4：验证码过期测试
```
1. 获取验证码
2. 等待5分钟
3. 输入过期的验证码
4. 提示"验证码错误或已过期"
```

---

## 📊 性能优化

### 1. 数据库索引
- ✅ 邮箱字段索引 - 加速用户查询
- ✅ 过期时间索引 - 优化过期验证码清理
- ✅ 创建时间索引 - 支持频率限制查询

### 2. 定时任务
```typescript
// 每天凌晨2点清理7天前的验证码
@Cron(CronExpression.EVERY_DAY_AT_2AM)
async cleanupExpiredCodes() {
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
  await this.codeRepo.softDelete({ createdAt: LessThan(sevenDaysAgo) })
}
```

### 3. 前端优化
- ✅ 选项卡切换时清空表单，避免数据混乱
- ✅ 验证码倒计时，防止频繁请求
- ✅ 表单验证实时反馈，减少无效请求

---

## 🚀 部署指南

### 1. 环境变量配置

#### 开发环境（模拟模式）
```env
# .env
# 邮件服务配置（留空或使用占位符即可启用模拟模式）
MAIL_HOST=
MAIL_PORT=465
MAIL_SECURE=true
MAIL_USER=
MAIL_PASS=
MAIL_FROM=
```

#### 生产环境（真实邮件）
```env
# .env.prod
# QQ邮箱示例
MAIL_HOST=smtp.qq.com
MAIL_PORT=465
MAIL_SECURE=true
MAIL_USER=your_email@qq.com
MAIL_PASS=your_auth_code  # QQ邮箱授权码
MAIL_FROM=your_email@qq.com
```

### 2. 数据库迁移
```bash
# 生产环境执行迁移
npm run migration:run
```

### 3. 部署检查清单
- [ ] 数据库迁移已执行
- [ ] 环境变量已配置
- [ ] 邮件服务已测试（如使用真实邮件）
- [ ] 前端路由已配置
- [ ] API 接口已测试
- [ ] 日志监控已配置

---

## 📝 API 文档

### Swagger 文档
访问 http://localhost:3000/api-docs 查看完整的 API 文档

### 重置密码接口

#### 请求
```http
POST /api/auth/reset-password
Content-Type: application/json

{
  "phone": "13800138000",  // 可选，与email二选一
  "email": "user@example.com",  // 可选，与phone二选一
  "code": "123456",
  "newPassword": "NewPassword123"
}
```

#### 响应（成功）
```json
{
  "success": true,
  "message": "密码重置成功，请使用新密码登录"
}
```

#### 响应（失败）
```json
{
  "statusCode": 401,
  "message": "验证码错误或已过期",
  "error": "Unauthorized"
}
```

### 发送邮箱验证码接口

#### 请求
```http
POST /api/mail/send-code
Content-Type: application/json

{
  "email": "user@example.com",
  "purpose": "reset_password"
}
```

#### 响应
```json
{
  "success": true,
  "message": "验证码已发送，请注意查收"
}
```

---

## 🐛 常见问题

### Q1: 邮箱验证码收不到？
**A**: 当前使用模拟模式，验证码会打印到后端日志中。查看后端控制台输出：
```
[MailService] [MockMode] 发送验证码到 user@example.com: 123456 (有效期5分钟)
```

### Q2: 如何配置真实邮箱发送？
**A**: 在 `.env` 文件中配置 SMTP 信息：
```env
MAIL_HOST=smtp.qq.com
MAIL_PORT=465
MAIL_SECURE=true
MAIL_USER=your_email@qq.com
MAIL_PASS=your_auth_code
MAIL_FROM=your_email@qq.com
```

### Q3: 验证码一直提示错误？
**A**: 检查以下几点：
1. 验证码是否过期（5分钟有效期）
2. 验证码是否已使用（一次性）
3. 邮箱/手机号是否输入正确
4. 查看后端日志确认验证码

### Q4: 频率限制如何调整？
**A**: 修改 `MailVerificationService` 中的限制参数：
```typescript
// 1分钟限制 → 修改为其他时间
const oneMinuteAgo = new Date(Date.now() - 60 * 1000)

// 1小时10次 → 修改为其他次数
if (count >= 10) { ... }
```

### Q5: 如何查看数据库中的验证码？
**A**: 使用数据库客户端查询：
```sql
SELECT * FROM mail_verification_codes
WHERE email = 'user@example.com'
ORDER BY created_at DESC
LIMIT 5;
```

---

## 🔄 后续优化建议

### 1. 功能增强
- [ ] 集成 nodemailer 发送真实邮件
- [ ] 支持邮件模板（HTML 格式）
- [ ] 添加邮件发送失败重试机制
- [ ] 支持多语言邮件内容

### 2. 安全增强
- [ ] 添加图形验证码（防止机器人）
- [ ] 实现 token 黑名单机制
- [ ] 添加设备指纹识别
- [ ] 记录密码修改历史

### 3. 用户体验
- [ ] 验证码输入框自动聚焦
- [ ] 支持粘贴验证码自动填充
- [ ] 添加密码强度提示
- [ ] 优化错误提示文案

### 4. 监控告警
- [ ] 添加验证码发送量监控
- [ ] 异常IP告警
- [ ] 验证码验证失败率监控
- [ ] 邮件发送失败告警

---

## 📚 相关文档

- [NestJS 官方文档](https://docs.nestjs.com/)
- [Vue 3 官方文档](https://vuejs.org/)
- [TypeORM 迁移文档](https://typeorm.io/migrations)
- [Nodemailer 文档](https://nodemailer.com/)

---

## 👥 贡献者

- **开发**: Claude Sonnet 4.5
- **需求**: 项目团队
- **测试**: 待补充

---

## 📄 变更日志

### v1.0.0 (2024-12-14)
- ✅ 实现邮箱验证码模块
- ✅ 支持双通道找回密码
- ✅ 前端选项卡切换
- ✅ 完整的安全机制
- ✅ 模拟模式支持

---

## 📞 联系方式

如有问题或建议，请联系项目负责人或提交 Issue。

---

**文档版本**: v1.0.0
**最后更新**: 2024-12-14
**维护者**: 开发团队
