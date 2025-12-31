# T2 Education - 医学在职考研在线学习平台

一个基于 Vue 3 + NestJS 的全栈在线学习平台，专注于医学在职考研培训，提供刷题、模拟考试、AI智能评估等功能。

## 📚 项目简介

T2 Education 是一个现代化的在线学习平台，采用前后端分离架构，为医学在职考研学生提供全方位的学习支持。

### ✨ 核心功能

- **用户系统**
  - 邮箱/手机号注册登录
  - 手机号验证码快捷登录
  - 忘记密码（支持邮箱和手机号双通道）
  - 用户协议签署

- **题库系统**
  - 智能刷题
  - 错题本管理
  - 题目收藏
  - OCR 图片识别（支持手写和印刷体）

- **考试系统**
  - 模拟考试
  - 实时计时
  - 自动批改
  - 成绩分析

- **AI 智能评估**
  - 知识点分析
  - 学习建议
  - 薄弱环节识别

- **积分系统**
  - 积分套餐购买
  - 在线支付集成
  - 积分消耗记录

- **管理后台**
  - 用户管理
  - 题库管理
  - 积分管理
  - 数据统计

## 🏗️ 技术栈

### 前端 (Frontend)
- **框架**: Vue 3 + TypeScript
- **构建工具**: Vite
- **路由**: Vue Router
- **状态管理**: Pinia
- **UI 组件**: 自定义组件 + Lucide Icons
- **HTTP 客户端**: Axios
- **样式**: Tailwind CSS

### 后端 (Backend)
- **框架**: NestJS + TypeScript
- **数据库**: PostgreSQL
- **ORM**: TypeORM
- **认证**: JWT
- **验证**: class-validator
- **文档**: Swagger
- **短信服务**: 阿里云短信
- **AI 服务**: SiliconFlow API
- **OCR 服务**: Doc2X API
- **支付**: 云梦智联支付平台

### DevOps
- **容器化**: Docker + Docker Compose
- **CI/CD**: GitLab CI/CD
- **代码质量**: ESLint + Prettier
- **Git Hooks**: Husky

## 📦 项目结构

```
t2-education/
├── backend/                 # 后端服务
│   ├── src/
│   │   ├── modules/        # 业务模块
│   │   ├── migrations/     # 数据库迁移
│   │   ├── common/         # 公共模块
│   │   └── main.ts         # 入口文件
│   ├── .env.example        # 环境变量示例
│   ├── docker-compose.yml  # Docker 配置
│   └── package.json
├── frontend/               # 前端应用
│   ├── src/
│   │   ├── views/         # 页面组件
│   │   ├── components/    # 公共组件
│   │   ├── api/           # API 接口
│   │   ├── stores/        # 状态管理
│   │   └── router/        # 路由配置
│   ├── .env.example       # 环境变量示例
│   └── package.json
└── README.md              # 项目说明
```

## 🚀 快速开始

### 环境要求

- Node.js >= 18.0.0
- PostgreSQL >= 14
- npm 或 yarn

### 安装步骤

#### 1. 克隆项目

```bash
git clone https://github.com/your-username/t2-education.git
cd t2-education
```

#### 2. 后端配置

```bash
cd backend
npm install

# 复制环境变量文件并配置
cp .env.example .env
# 编辑 .env 文件，填写数据库、API密钥等配置

# 运行数据库迁移
npm run migration:run

# 启动开发服务器
npm run start:dev
```

后端服务将在 `http://localhost:3000` 启动

#### 3. 前端配置

```bash
cd frontend
npm install

# 复制环境变量文件并配置
cp .env.example .env.local
# 编辑 .env.local 文件，配置后端 API 地址

# 启动开发服务器
npm run dev
```

前端应用将在 `http://localhost:5173` 启动

## 🔧 配置说明

### 后端环境变量

主要配置项（详见 `backend/.env.example`）：

```bash
# 数据库配置
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=your_password
DB_DATABASE=t2_education

# JWT 密钥
JWT_SECRET=your-jwt-secret-key-at-least-32-characters
JWT_REFRESH_SECRET=your-jwt-refresh-secret-key

# 第三方服务 API 密钥
DOC2X_API_KEY=your_doc2x_api_key_here
SILICONFLOW_API_KEY=your_siliconflow_api_key_here
SMS_ACCESS_KEY_ID=your_access_key_id_here
SMS_ACCESS_KEY_SECRET=your_access_key_secret_here

# 支付配置
PAYMENT_MERCHANT_ID=your_merchant_id_here
PAYMENT_MERCHANT_KEY=your_merchant_key_here
```

### 前端环境变量

```bash
# 后端 API 配置
VITE_API_BASE_URL=http://localhost:3000
VITE_API_PREFIX=/api

# 应用配置
VITE_APP_TITLE=T2 Education
```

## 📖 开发指南

### 代码规范

项目使用 ESLint 和 Prettier 进行代码格式化和质量检查：

```bash
# 后端
cd backend
npm run lint          # 检查并自动修复
npm run lint:check    # 仅检查

# 前端
cd frontend
npm run lint          # 检查并自动修复
```

### 数据库迁移

```bash
cd backend

# 创建新的迁移文件
npm run migration:create -- src/migrations/YourMigrationName

# 运行迁移
npm run migration:run

# 回滚迁移
npm run migration:revert
```

### API 文档

启动后端服务后，访问 `http://localhost:3000/api/docs` 查看 Swagger API 文档。

## 🐳 Docker 部署

### 后端部署

```bash
cd backend
docker-compose up -d
```

### 前端部署

```bash
cd frontend
docker-compose up -d
```

## 🧪 测试

```bash
# 后端单元测试
cd backend
npm run test

# 前端单元测试
cd frontend
npm run test
```

## 📝 许可证

本项目采用 MIT 许可证。详见 [LICENSE](LICENSE) 文件。

## 🤝 贡献指南

欢迎提交 Issue 和 Pull Request！

1. Fork 本项目
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 提交 Pull Request

## 📞 联系方式

如有问题或建议，请通过以下方式联系：

- 提交 Issue: [GitHub Issues](https://github.com/your-username/t2-education/issues)
- Email: your-email@example.com

## 🙏 致谢

感谢以下开源项目和服务：

- [Vue.js](https://vuejs.org/)
- [NestJS](https://nestjs.com/)
- [TypeORM](https://typeorm.io/)
- [Tailwind CSS](https://tailwindcss.com/)
- [Doc2X](https://doc2x.noedgeai.com/)
- [SiliconFlow](https://siliconflow.cn/)

---

⭐️ 如果这个项目对你有帮助，请给一个 Star！
