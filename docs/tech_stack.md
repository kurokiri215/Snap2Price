# 技术栈

> AI 拍照识物与智能比价购物助手 - 技术栈详细说明

---

## 一、技术栈总览

| 层级 | 技术 | 版本 | 说明 |
|-----|------|------|------|
| **客户端** | Flutter | 3.24+ (stable) | 跨平台开发框架 |
| **客户端语言** | Dart | 3.5+ | Flutter官方语言 |
| **后端** | Node.js | v20.x LTS | 服务端运行环境 |
| **后端语言** | TypeScript | v5.x | 类型安全的JavaScript |
| **后端框架** | Express | ^4.18 | 轻量级Web框架 |
| **ORM** | Prisma | ^5.10 | 数据库ORM |
| **数据库** | PostgreSQL | v15+ | 关系型数据库 |
| **缓存** | Redis | v7+ | 缓存和会话存储 |
| **AI服务** | 火山引擎 | OpenAPI | AI模型服务 |

---

## 二、客户端技术栈

### 2.1 Flutter 框架

**选择理由**：
- 一套代码编译为 Android APK、iOS IPA、Flutter Web
- 满足比赛「移动端必须」要求，同时可用 Flutter Web 做本地评审演示
- Dart语言简单，AI生成代码质量稳定
- 热重载，快速迭代

### 2.2 Flutter 核心依赖

```yaml
# pubspec.yaml
dependencies:
  flutter:
    sdk: flutter

  # 相机功能
  camera: ^0.10.5

  # 网络请求
  http: ^1.1.0
  dio: ^5.4.0

  # 状态管理
  flutter_riverpod: ^2.4.9

  # 本地存储
  shared_preferences: ^2.2.2

  # 图片处理
  image_picker: ^1.0.4
  cached_network_image: ^3.3.0

  # UI组件
  flutter_animate: ^4.3.0

  # 工具
  uuid: ^4.3.0
  logger: ^2.0.0
```

### 2.3 Flutter 输出形式

| 输出 | 用途 | 说明 |
|-----|------|------|
| **Android APK** | 移动端体验 | 主要交付形式 |
| **Flutter Web** | 本地演示 | 评委可按文档在本机运行 |
| **iOS IPA** | 可选 | 无Mac环境可跳过 |

---

## 三、后端技术栈

### 3.1 Node.js + TypeScript

**选择理由**：
- 与Flutter前端技术栈统一（Dart/TS都是强类型）
- AI辅助开发效率高
- 火山引擎SDK支持完善
- 快速迭代

### 3.2 后端核心依赖

```json
{
  "dependencies": {
    "express": "^4.18.2",
    "cors": "^2.8.5",
    "helmet": "^7.1.0",

    "@prisma/client": "^5.10.0",
    "ioredis": "^5.3.2",

    "axios": "^1.6.0",
    "zod": "^3.22.0",

    "dotenv": "^16.4.0",
    "pino": "^8.17.0",
    "pino-pretty": "^10.3.0"
  },
  "devDependencies": {
    "typescript": "^5.3.0",
    "prisma": "^5.10.0",
    "@types/express": "^4.17.21",
    "ts-node": "^10.9.0",
    "nodemon": "^3.0.0"
  }
}
```

---

## 四、AI服务技术栈

### 4.1 火山引擎服务

| 服务 | 模型 | 用途 |
|-----|------|------|
| **豆包视觉模型** | doubao-vision | VLM商品识别 |
| **豆包大模型** | doubao-pro | LLM意图解析、建议生成 |
| **Embedding** | doubao-embedding | 商品相似度计算（可选） |

### 4.2 AI服务配置

```typescript
// 火山引擎配置
interface VolcengineConfig {
  accessKey: string;
  secretKey: string;
  endpoint: string;
  region: string;
}
```

### 4.3 选择理由

- 符合比赛推荐（火山引擎OpenAPI + TRAE IDE）
- 性价比高，API调用成本低
- 中文商品识别效果好
- 国内网络无延迟

---

## 五、数据库技术栈

### 5.1 PostgreSQL + Prisma

**Prisma Schema示例**：

```prisma
model Product {
  id          String   @id @default(uuid())
  platform    String
  title       String
  category    String
  brand       String?
  model       String?
  price       Float
  originalPrice Float?
  color       String?
  image       String
  sales       Int      @default(0)
  rating      Float    @default(0)
  reviewCount Int      @default(0)
  store       Json
  tags        String[]
  attributes  Json
  createdAt   DateTime @default(now())

  @@index([category, brand])
  @@index([price])
  @@index([rating])
}

model RecognitionSession {
  id          String   @id @default(uuid())
  imageUrl    String
  attributes  Json
  products    Json
  history     Json
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}
```

### 5.2 Redis用途

| 用途 | 说明 |
|-----|------|
| 会话缓存 | 存储用户会话上下文 |
| 商品缓存 | 缓存热门商品查询结果 |
| 识别结果缓存 | 缓存相似图片的识别结果 |

---

## 六、开发工具

| 工具 | 用途 |
|-----|------|
| VS Code + Flutter插件 | 主要编辑器 |
| Android Studio | Android模拟器管理 |
| Chrome | Flutter Web调试 |
| Docker | 本地环境部署 |
| Git | 版本控制 |

---

## 七、环境变量

### 后端 .env

```env
# 火山引擎
VOLCENGINE_ACCESS_KEY=
VOLCENGINE_SECRET_KEY=
VOLCENGINE_ENDPOINT=https://open.volcengineapi.com

# 数据库
DATABASE_URL=postgresql://user:pass@localhost:5432/product_ai

# Redis
REDIS_URL=redis://localhost:6379

# 服务
PORT=3000
NODE_ENV=development
```

### Flutter配置

```dart
// lib/config/app_config.dart
class AppConfig {
  static const String apiBaseUrl = 'http://localhost:3000/api/v1';
  static const bool isDebug = true;
}
```
