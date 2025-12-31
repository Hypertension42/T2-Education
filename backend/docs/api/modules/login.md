# 登录认证模块（Login & Authentication Module）

## 模块职责

负责用户登录认证，支持用户名密码登录和手机号验证码登录两种方式。提供完整的短信验证码生命周期管理，包括频率限制、过期清理和安全验证。

## 架构设计

### Auth 模块

- **Controller:** `src/modules/auth/auth.controller.ts` - 处理认证相关 HTTP 请求
- **Service:** `src/modules/auth/auth.service.ts` - 认证业务逻辑和 Token 管理
- **DTOs:**
  - `src/modules/auth/dto/login.dto.ts` - 用户名密码登录请求 DTO
  - `src/modules/auth/dto/phone-login.dto.ts` - 手机号登录请求 DTO
- **Module:** `src/modules/auth/auth.module.ts` - 模块配置

### SMS 模块

- **Controller:** `src/modules/sms/sms.controller.ts` - 处理短信验证码相关 HTTP 请求
- **Services:**
  - `src/modules/sms/sms.service.ts` - 短信发送服务（封装阿里云短信 API）
  - `src/modules/sms/sms-verification.service.ts` - 验证码业务逻辑和验证管理
- **Entities:**
  - `src/modules/sms/entities/sms-verification-code.entity.ts` - 短信验证码实体
- **DTOs:**
  - `src/modules/sms/dto/send-code.dto.ts` - 发送验证码请求 DTO
  - `src/modules/sms/dto/verify-code.dto.ts` - 验证验证码请求 DTO
- **Module:** `src/modules/sms/sms.module.ts` - 模块配置

### 数据库迁移

- **Migration 1:** `src/migrations/1765644418000-AddPhoneToUsers.ts` - 为 users 表添加手机号字段
- **Migration 2:** `src/migrations/1765644775001-CreateSmsVerificationCodesTable.ts` - 创建短信验证码表

## 核心功能

### 1. 用户名密码登录

- **实现位置:** `auth.service.ts:login()` (第 108 行)
- **接口路径:** `POST /api/auth/login`
- **设计说明:**
  - 验证用户名和密码
  - 检查用户状态（是否被禁用）
  - 检查是否需要签署协议
  - 更新最后登录时间
  - 生成 JWT Token 并返回用户信息
- **业务流程:**
  1. 查找用户（通过用户名，包含密码字段）
  2. 检查用户状态（必须为 ACTIVE）
  3. 验证密码（使用 bcrypt）
  4. 检查是否需要重新签署协议（管理员除外）
  5. 更新最后登录时间
  6. 生成 JWT Token（包含 sub、username、role）
  7. 返回 accessToken 和用户信息

### 2. 手机号验证码登录

- **实现位置:** `auth.service.ts:loginWithPhone()` (第 204 行)
- **接口路径:** `POST /api/auth/phone/login`
- **设计说明:**
  - 验证手机号和验证码
  - 未注册用户自动创建账户（场景 B）
  - 自动标记手机号已验证
  - 检查用户状态（是否被禁用）
  - 检查是否需要签署协议
  - 生成 JWT Token 并返回用户信息
- **业务流程:**
  1. 验证验证码（调用 `SmsVerificationService.verifyCode()`）
  2. 查找用户（通过手机号）
  3. 如果用户不存在，自动创建新用户 + 创建积分账户（事务）
  4. 检查用户状态（必须为 ACTIVE）
  5. 标记手机号已验证（如果尚未验证）
  6. 检查是否需要重新签署协议
  7. 更新最后登录时间
  8. 生成 JWT Token
  9. 返回 accessToken 和用户信息

### 3. 发送验证码

- **实现位置:** `sms-verification.service.ts:sendCode()` (第 37 行)
- **接口路径:** `POST /api/sms/send-code`
- **设计说明:**
  - 生成 6 位随机数字验证码
  - 验证码有效期 5 分钟
  - 支持多种用途：登录（login）、注册（register）、重置密码（reset_password）
  - 频率限制：同一手机号 1 分钟内只能发送 1 次
  - IP 限制：同一 IP 1 小时内最多发送 10 次
  - 支持模拟模式（开发环境无需真实短信服务）
- **安全机制:**
  - 验证码存储到数据库，记录 IP 地址
  - 发送前检查频率限制，防止恶意刷验证码
  - 真实模式调用阿里云短信 API，模拟模式打印到日志

### 4. 验证验证码

- **实现位置:** `sms-verification.service.ts:verifyCode()` (第 87 行)
- **接口路径:** `POST /api/sms/verify-code`（可选，主要用于测试）
- **设计说明:**
  - 查询最新的未验证验证码
  - 检查验证码是否过期（5 分钟有效期）
  - 验证成功后标记为已使用，防止重复使用
  - 验证失败返回 false，不抛出异常
- **验证流程:**
  1. 查询数据库中匹配的验证码（phone + code + purpose + verified=false）
  2. 检查是否过期（expiresAt < now）
  3. 验证成功后更新 verified=true 和 verifiedAt
  4. 返回验证结果

### 5. 清理过期验证码（定时任务）

- **实现位置:** `sms-verification.service.ts:cleanExpiredCodes()` (第 206 行)
- **执行频率:** 每 10 分钟执行一次
- **设计说明:**
  - 使用 `@Cron` 装饰器定义定时任务
  - 软删除过期的验证码（设置 deletedAt）
  - 记录清理数量到日志

## 数据库设计

### 主表：users（用户表）- 新增字段

- **新增字段:**
  - `phone` (varchar(20), nullable, unique) - 手机号
  - `phone_verified` (boolean, default: false) - 手机号是否已验证
- **索引:**
  - 唯一索引：`IDX_users_phone` (phone)
- **Migration:** `1765644418000-AddPhoneToUsers.ts`

### 新表：sms_verification_codes（短信验证码表）

- **字段:**
  - `id` (uuid, PK) - 主键 ID
  - `phone` (varchar(20)) - 手机号
  - `code` (varchar(6)) - 验证码（6 位数字）
  - `purpose` (enum) - 用途（login/register/reset_password）
  - `expires_at` (timestamp) - 过期时间
  - `verified` (boolean, default: false) - 是否已验证
  - `verified_at` (timestamp, nullable) - 验证时间
  - `ip_address` (varchar(45), nullable) - 请求 IP 地址
  - `created_at` (timestamp) - 创建时间
  - `updated_at` (timestamp) - 更新时间
  - `deleted_at` (timestamp, nullable) - 软删除时间
- **索引:**
  - 单列索引：`IDX_sms_verification_codes_phone` (phone)
  - 单列索引：`IDX_sms_verification_codes_purpose` (purpose)
  - 单列索引：`IDX_sms_verification_codes_verified` (verified)
  - 单列索引：`IDX_sms_verification_codes_expires_at` (expires_at)
  - 复合索引：`IDX_sms_verification_codes_phone_purpose_verified` (phone, purpose, verified)
- **Migration:** `1765644775001-CreateSmsVerificationCodesTable.ts`

## 技术亮点

### 1. 模拟模式设计

- **问题:** 开发环境没有真实的阿里云短信服务配置
- **解决方案:**
  - 检测配置是否为空或包含占位符（如 `your_access_key_id`）
  - 自动启用模拟模式，验证码打印到日志
  - 生产环境配置真实密钥后自动切换到真实模式
  - 无需修改代码，通过环境变量控制
- **实现位置:** `sms.service.ts:isMockMode()` (第 68 行)

### 2. 频率限制机制

- **手机号限制:**
  - 同一手机号 1 分钟内只能发送 1 次
  - 查询最近 1 分钟内的验证码记录
  - 超限时返回剩余等待秒数
  - 实现位置：`sms-verification.service.ts:checkPhoneRateLimit()` (第 137 行)

- **IP 限制:**
  - 同一 IP 1 小时内最多发送 10 次
  - 防止恶意刷验证码攻击
  - 实现位置：`sms-verification.service.ts:checkIpRateLimit()` (第 173 行)

### 3. 验证码安全设计

- **一次性使用:** 验证成功后标记为已使用（verified=true），防止重复使用
- **时效性:** 5 分钟有效期，过期自动失效
- **软删除:** 定时任务软删除过期验证码，保留审计记录
- **IP 记录:** 记录请求 IP，便于追踪异常行为

### 4. 事务原子性

- **手机号登录场景（新用户）:** 创建用户 + 创建积分账户
  - 实现位置：`auth.service.ts:loginWithPhone()` (第 233 行)
  - 使用 `dataSource.transaction()` 确保原子性
  - 任意一步失败则全部回滚

### 5. 阿里云短信 API 集成

- **签名算法:** HMAC-SHA1
- **请求方式:** GET 请求 + URL 参数
- **参数编码:** 符合阿里云规范的 URL 编码
- **超时控制:** 10 秒超时
- **实现位置:** `sms.service.ts:sendSms()` (第 128 行)

## 业务集成

### 与用户模块集成

- **调用位置:** `users.service.ts:createByPhone()` (新增方法)
- **触发时机:** 手机号登录时用户不存在
- **业务逻辑:**
  - 自动生成用户名（phone_前8位手机号）
  - 自动生成邮箱（phone@temp.com）
  - 不设置密码（password 为 null）
  - 手机号已验证（phone_verified=true）
  - 用户状态为 ACTIVE

### 与积分模块集成

- **调用位置:** `auth.service.ts:loginWithPhone()` (第 238 行)
- **触发时机:** 手机号登录创建新用户后
- **初始积分:** 1000 积分（赠送）

### 与协议模块集成

- **调用位置:** `auth.service.ts:loginWithPhone()` (第 269 行)
- **触发时机:** 手机号登录成功后
- **业务逻辑:** 检查是否需要重新签署协议（管理员除外）

## 环境配置

### 阿里云短信配置（.env）

```env
# 阿里云短信服务配置
SMS_ACCESS_KEY_ID=your_access_key_id
SMS_ACCESS_KEY_SECRET=your_access_key_secret
SMS_SIGN_NAME=your_sign_name
SMS_TEMPLATE_CODE=your_template_code
SMS_REGION=cn-hangzhou
```

### 模拟模式

- 如果配置为空或包含 `your_` 前缀，自动启用模拟模式
- 模拟模式下验证码打印到日志：`[MockMode] 发送验证码到 13800138000: 123456 (有效期5分钟)`

## 接口文档

### 1. 用户名密码登录

**请求:**
```http
POST /api/auth/login
Content-Type: application/json

{
  "username": "testuser",
  "password": "password123"
}
```

**响应:**
```json
{
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "uuid",
      "username": "testuser",
      "email": "test@example.com",
      "role": "student",
      "status": "active",
      "fullName": null,
      "avatar": null,
      "lastLoginAt": "2025-12-14T10:00:00.000Z",
      "createdAt": "2025-12-14T10:00:00.000Z",
      "updatedAt": "2025-12-14T10:00:00.000Z"
    },
    "requireAgreements": []
  }
}
```

**错误响应:**
```json
{
  "statusCode": 401,
  "message": "用户名或密码错误"
}
```

### 2. 发送验证码

**请求:**
```http
POST /api/sms/send-code
Content-Type: application/json

{
  "phone": "13800138000",
  "purpose": "login"
}
```

**响应:**
```json
{
  "success": true,
  "message": "验证码已发送，请注意查收"
}
```

**错误响应:**
```json
{
  "statusCode": 429,
  "message": "发送过于频繁，请 45 秒后再试"
}
```

### 3. 手机号验证码登录

**请求:**
```http
POST /api/auth/phone/login
Content-Type: application/json

{
  "phone": "13800138000",
  "code": "123456"
}
```

**响应:**
```json
{
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "uuid",
      "username": "phone_13800138",
      "email": "13800138000@temp.com",
      "role": "student",
      "status": "active",
      "fullName": null,
      "avatar": null,
      "lastLoginAt": "2025-12-14T10:00:00.000Z",
      "createdAt": "2025-12-14T10:00:00.000Z",
      "updatedAt": "2025-12-14T10:00:00.000Z"
    },
    "requireAgreements": ["user_agreement", "privacy_policy"]
  }
}
```

**错误响应:**
```json
{
  "statusCode": 401,
  "message": "验证码错误或已过期"
}
```

### 4. 验证验证码（测试接口）

**请求:**
```http
POST /api/sms/verify-code
Content-Type: application/json

{
  "phone": "13800138000",
  "code": "123456",
  "purpose": "login"
}
```

**响应:**
```json
{
  "success": true,
  "valid": true,
  "message": "验证码正确"
}
```

详细接口参数和返回值见运行中的 Swagger 文档：`http://localhost:3001/api-docs`

## 使用场景

### 场景 A：用户名密码登录

1. 用户输入用户名和密码，点击"登录"
2. 前端调用 `POST /api/auth/login`
3. 后端验证用户名和密码
4. 后端返回 JWT Token 和用户信息
5. 前端保存 Token，跳转到首页
6. 如果 `requireAgreements` 不为空，前端引导用户签署协议

### 场景 B：已注册用户手机号登录

1. 用户输入手机号，点击"获取验证码"
2. 前端调用 `POST /api/sms/send-code`
3. 用户收到验证码短信（或查看日志）
4. 用户输入验证码，点击"登录"
5. 前端调用 `POST /api/auth/phone/login`
6. 后端验证验证码，返回 JWT Token
7. 前端保存 Token，跳转到首页

### 场景 C：未注册用户手机号登录（自动注册）

1. 用户输入手机号，点击"获取验证码"
2. 前端调用 `POST /api/sms/send-code`
3. 用户收到验证码短信（或查看日志）
4. 用户输入验证码，点击"登录"
5. 前端调用 `POST /api/auth/phone/login`
6. 后端验证验证码，发现用户不存在
7. 后端自动创建新用户 + 创建积分账户（事务）
8. 后端返回 JWT Token 和用户信息
9. 前端保存 Token，跳转到首页
10. 如果 `requireAgreements` 不为空，前端引导用户签署协议

## 测试建议

### 单元测试

- [ ] `AuthService.login()` - 测试用户名密码登录
- [ ] `AuthService.loginWithPhone()` - 测试手机号登录
- [ ] `SmsService.sendVerificationCode()` - 测试模拟模式和真实模式
- [ ] `SmsVerificationService.sendCode()` - 测试频率限制
- [ ] `SmsVerificationService.verifyCode()` - 测试验证逻辑

### 集成测试

- [ ] 用户名密码登录 → 返回 Token
- [ ] 发送验证码 → 验证验证码 → 登录成功
- [ ] 频率限制：1 分钟内重复发送
- [ ] IP 限制：1 小时内发送 10 次
- [ ] 验证码过期：5 分钟后验证失败
- [ ] 验证码重复使用：验证后再次验证失败
- [ ] 未注册用户自动创建账户

### 手动测试

1. 启动后端服务
2. 访问 Swagger 文档：`http://localhost:3001/api-docs`
3. 测试用户名密码登录接口
4. 测试发送验证码接口
5. 查看日志获取验证码（模拟模式）
6. 测试手机号登录接口
7. 验证返回的 Token 和用户信息

## 文档维护说明

- 本文档遵循"文档即代码"原则
- 具体实现细节请查看源码和代码注释
- 模块架构调整时请同步更新本文档
- 文档版本：v1.0
- 最后更新：2025-12-14
