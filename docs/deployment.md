# 部署方案

> AI 拍照识物与智能比价购物助手 - 部署策略

---

## 一、部署目标

| 目标 | 说明 |
|-----|------|
| Flutter Web | 线上演示，评委可直接访问 |
| Android APK | 提供安装包下载 |
| Node.js后端 | API服务运行 |

---

## 本地演示入口

本地 Mock 演示优先参考 [demo_runbook.md](demo_runbook.md)。

当前可演示能力：

- Flutter 图片选择/拍照输入。
- Mock AI 识别和商品检索。
- 智能建议卡片点击执行排序或筛选。
- 自然语言筛选。
- 跨平台比价统计。
- 属性修正后重新检索。

当前限制：

- 火山引擎真实 Provider 尚未完成签名请求客户端。
- 线上 Web/API 地址尚未配置。
- Web release 构建已在 2026-05-25 通过，产物路径为 `flutter_app/build/web`。
- Android APK release 构建已在 2026-05-25 通过，产物路径为 `flutter_app/build/app/outputs/flutter-apk/app-release.apk`。
- Android 构建已配置国内 Gradle/Maven 镜像，并禁用 Kotlin incremental 以规避 Windows 跨盘缓存问题。

---

## 二、Flutter Web部署

### 2.1 构建命令

```bash
cd flutter_app
flutter build web --release
```

### 2.2 输出目录

```
flutter_app/build/web/
├── index.html
├── main.dart.js
├── assets/
└── favicon.png
```

### 2.3 部署平台

| 平台 | 方案 | 成本 |
|-----|------|------|
| **Vercel** | 推荐，一键部署 | 免费 |
| **Cloudflare Pages** | 备选 | 免费 |
| **GitHub Pages** | 备选 | 免费 |

### 2.4 Vercel部署步骤

```bash
# 1. 安装Vercel CLI
npm i -g vercel

# 2. 登录
vercel login

# 3. 部署
cd flutter_app/build/web
vercel --prod
```

---

## 三、Node.js后端部署

### 3.1 Dockerfile

```dockerfile
FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY prisma ./prisma
RUN npx prisma generate

COPY dist ./dist

EXPOSE 3000

CMD ["node", "dist/index.js"]
```

### 3.2 docker-compose.yml

```yaml
version: '3.8'

services:
  backend:
    build: ./backend
    ports:
      - "3000:3000"
    environment:
      - DATABASE_URL=postgresql://user:pass@postgres:5432/product_ai
      - REDIS_URL=redis://redis:6379
      - VOLCENGINE_ACCESS_KEY=${VOLCENGINE_ACCESS_KEY}
      - VOLCENGINE_SECRET_KEY=${VOLCENGINE_SECRET_KEY}
    depends_on:
      - postgres
      - redis

  postgres:
    image: postgres:15-alpine
    environment:
      POSTGRES_DB: product_ai
      POSTGRES_USER: user
      POSTGRES_PASSWORD: pass
    volumes:
      - postgres_data:/var/lib/postgresql/data

  redis:
    image: redis:7-alpine
    volumes:
      - redis_data:/data

volumes:
  postgres_data:
  redis_data:
```

### 3.3 部署平台

| 平台 | 方案 | 成本 |
|-----|------|------|
| **Railway** | 推荐，Docker部署 | 免费额度 |
| **Render** | 备选 | 免费 |
| **云服务器** | 生产方案 | 付费 |

### 3.4 Railway部署步骤

```bash
# 1. 安装Railway CLI
npm i -g railway

# 2. 登录
railway login

# 3. 初始化项目
railway init

# 4. 部署
railway up
```

---

## 四、Android APK构建

### 4.1 构建命令

```bash
cd flutter_app

# Debug版本（快速）
flutter build apk --debug

# Release版本（正式）
flutter build apk --release
```

### 4.2 输出位置

```
flutter_app/build/app/outputs/flutter-apk/
└── app-release.apk
```

### 4.3 发布方式

| 方式 | 说明 |
|-----|------|
| GitHub Release | 提供下载链接 |
| 云盘分享 | 百度盘/阿里云盘 |
| 项目文档 | README中提供链接 |

---

## 五、环境变量配置

### 5.1 后端 .env

```env
# 火山引擎
VOLCENGINE_ACCESS_KEY=your_access_key
VOLCENGINE_SECRET_KEY=your_secret_key

# 数据库
DATABASE_URL=postgresql://user:pass@host:5432/product_ai

# Redis
REDIS_URL=redis://host:6379

# 服务
PORT=3000
NODE_ENV=production
```

### 5.2 Flutter配置

```dart
// lib/config/env_config.dart
class EnvConfig {
  static const String apiBaseUrl = 'https://your-backend-url';
  static const bool isProduction = true;
}
```

---

## 六、部署检查清单

### 部署前

- [ ] 火山引擎API密钥已配置
- [ ] 数据库已初始化
- [ ] 模拟数据已填充
- [ ] 环境变量已设置

### 部署后

- [ ] Flutter Web可访问
- [ ] API端点可调用
- [ ] 摄像头功能可工作
- [ ] 核心功能可演示

---

## 七、演示准备

### 线上演示

| 演示项 | 链接示例 |
|-------|---------|
| Flutter Web | https://your-app.vercel.app |
| API文档 | https://your-backend.railway.app/api-docs |

### 本地演示

```bash
# 启动后端
cd backend && docker-compose up

# 启动前端
cd flutter_app && flutter run -d chrome
```

### 演示视频

- 时长：3-5分钟
- 内容：完整功能演示
- 格式：MP4
- 存放：项目docs目录或云盘
