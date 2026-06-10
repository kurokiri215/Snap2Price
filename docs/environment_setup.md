# 项目环境配置总览

> 本文汇总整个项目从本地开发、AI 接入、移动端打包到本地演示所需的环境。当前不再准备线上部署，历史部署选项仅作为后续扩展参考。

---

## 当前环境检查（2026-05-23）

| 环境 | 当前状态 | 检查命令 | 说明 |
|-----|----------|----------|------|
| Node.js | 已配置：v20.19.5 | `node --version` | 后端开发可用 |
| npm | 已配置：10.8.2 | `npm --version` | 后端依赖和脚本可用 |
| Git | 已配置：2.52.0 | `git --version` | 已推送到 GitHub |
| Docker | 已配置：29.1.2 | `docker --version` | 后续可用于 PostgreSQL/Redis/后端容器 |
| Flutter SDK | 未配置 | `flutter --version` | 当前阻塞 `flutter_app/` 创建 |
| Chrome | 待确认 | `flutter doctor -v` | Flutter Web 需要 |
| Android Studio/SDK | 待确认 | `flutter doctor -v` | Android APK 需要 |
| 火山引擎 API Key | 待配置 | 检查 `.env` | 当前使用 Mock AI，不阻塞后端 Mock 开发 |
| PostgreSQL/Redis | 可暂缓 | Docker 或本机服务 | 当前使用 JSON Mock 数据，不阻塞 P0 Mock 闭环 |

---

## 一、当前阶段必须配置

### 1. Flutter SDK（当前唯一阻塞项）

用途：

- 创建 `flutter_app/`
- 运行 Flutter Web
- 后续构建 Android APK

配置教程：

- 详细步骤见 [flutter_setup.md](flutter_setup.md)

完成标准：

```powershell
flutter --version
flutter doctor -v
flutter devices
```

如果只先做 Web，`flutter doctor -v` 中 Flutter 和 Chrome 可用即可；Android 相关警告可以暂时记录，不阻塞 Web 开发。

---

## 二、后端本地开发环境

### 1. Node.js 与 npm

当前已满足。推荐版本：

- Node.js 20.x LTS
- npm 10.x

检查：

```powershell
node --version
npm --version
```

后端常用命令：

```powershell
cd backend
npm install
npm run dev
npm run typecheck
npm test
npm run build
```

### 2. 后端环境变量

创建本地环境文件：

```powershell
Copy-Item backend\.env.example backend\.env
```

开发 Mock 模式下保持：

```env
AI_PROVIDER=mock
PORT=3000
NODE_ENV=development
API_PREFIX=/api/v1
```

真实 AI 模式下再补：

```env
AI_PROVIDER=volcengine
VOLCENGINE_ACCESS_KEY=你的火山引擎AccessKey
VOLCENGINE_SECRET_KEY=你的火山引擎SecretKey
VOLCENGINE_ENDPOINT=https://open.volcengineapi.com
VOLCENGINE_REGION=cn-beijing
```

注意：

- `backend/.env` 不要提交到 Git。
- 真实密钥只放在本机环境变量、部署平台 Secret 或 `.env`。

---

## 三、数据库与缓存环境

当前项目保留两种运行方式：

- 快速 Demo：不强制需要 PostgreSQL/Redis，后端读取 `data/mock_products.json`，请求保护使用进程内 memory。
- 生产级本地演示：使用 PostgreSQL 作为商品数据源，使用 Redis 做分布式限流和并发保护。

生产级本地演示需要：

- PostgreSQL 16（或 15+）
- Redis 7+
- Docker Desktop

### 1. Docker Desktop

当前已安装 Docker CLI。还需要确认 Docker Desktop 正在运行：

```powershell
docker info
```

如果未运行，打开 Docker Desktop 后重试。

### 2. 快速 Demo：不配置 PostgreSQL/Redis

`backend\.env` 设置：

```env
DATA_SOURCE=mock
REQUEST_GUARD_STORE=memory
AI_PROVIDER=mock
PORT=3000
API_PREFIX=/api/v1
```

启动：

```powershell
cd D:\AI_byte_class\backend
npm install
npm run dev
```

### 3. PostgreSQL/Redis 本地启动方案

创建并启动 PostgreSQL：

```powershell
docker volume create ai-byte-postgres-data
docker run -d --name ai-byte-postgres `
  -e POSTGRES_PASSWORD=postgres `
  -e POSTGRES_DB=product_ai `
  -p 5432:5432 `
  -v ai-byte-postgres-data:/var/lib/postgresql/data `
  postgres:16
```

创建并启动 Redis。必须带 `-p 6379:6379`，否则后端无法通过 `localhost:6379` 连接：

```powershell
docker volume create ai-byte-redis-data
docker run -d --name ai-byte-redis `
  -p 6379:6379 `
  -v ai-byte-redis-data:/data `
  redis:7-alpine redis-server --appendonly yes
```

容器已经存在时：

```powershell
docker start ai-byte-postgres
docker start ai-byte-redis
```

Redis 容器缺少端口映射时，删除容器并重建，保留 volume：

```powershell
docker stop ai-byte-redis
docker rm ai-byte-redis
docker run -d --name ai-byte-redis `
  -p 6379:6379 `
  -v ai-byte-redis-data:/data `
  redis:7-alpine redis-server --appendonly yes
```

初始化 PostgreSQL schema：

```powershell
cd D:\AI_byte_class
Get-Content .\backend\sql\001_product_schema.sql | docker exec -i ai-byte-postgres psql -U postgres -d product_ai
```

导入 Mock 商品：

```powershell
cd D:\AI_byte_class\backend
npm run db:import:mock
```

`backend\.env` 设置：

```env
DATA_SOURCE=postgres
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/product_ai
REQUEST_GUARD_STORE=redis
REDIS_URL=redis://localhost:6379
AI_PROVIDER=mock
PORT=3000
API_PREFIX=/api/v1
```

连接检查：

```powershell
docker ps
docker exec -it ai-byte-postgres psql -U postgres -d product_ai -c "select count(*) from products;"
docker exec -it ai-byte-redis redis-cli ping
Invoke-RestMethod http://localhost:3000/api/v1/health
```

---

## 四、火山引擎 AI 环境

当前后端默认使用 Mock AI，真实火山引擎可在 P3 阶段接入。

需要准备：

- 火山引擎账号
- 已开通豆包视觉模型或相关视觉理解服务
- 已开通豆包大模型文本服务
- Access Key ID
- Secret Access Key
- 服务区域 Region
- 模型 ID 或 Endpoint 参数

配置步骤：

1. 登录火山引擎控制台。
2. 开通需要的视觉和大模型服务。
3. 在访问控制/IAM 中创建访问密钥。
4. 把密钥写入本机 `backend/.env` 或部署平台 Secret。
5. 把 `AI_PROVIDER` 改为 `volcengine`。
6. 运行后端 AI smoke test（后续实现真实 Provider 后补充）。

安全要求：

- 不把密钥写进代码、文档示例、测试快照或 GitHub。
- 日志不得输出完整图片 base64 和密钥。
- 本项目保留 Mock Provider，便于无密钥开发和演示。

---

## 五、Flutter Web 环境

需要：

- Flutter SDK
- Chrome

检查：

```powershell
flutter devices
```

应看到类似：

```text
Chrome (web) • chrome • web-javascript
```

项目创建后运行：

```powershell
cd flutter_app
flutter run -d chrome
flutter analyze
```

---

## 六、Android APK 环境

需要：

- Flutter SDK
- Android Studio
- Android SDK
- Android SDK Command-line Tools
- Android SDK Build-Tools
- Android Emulator 或真实 Android 手机

检查：

```powershell
flutter doctor -v
flutter devices
```

接受许可：

```powershell
flutter doctor --android-licenses
```

构建 APK：

```powershell
cd flutter_app
flutter build apk --debug
flutter build apk --release
```

输出位置：

```text
flutter_app/build/app/outputs/flutter-apk/
```

---

## 七、GitHub 与 SSH

当前远程仓库已配置：

```text
git@github.com:kurokiri215/Snap2Price.git
```

检查：

```powershell
git remote -v
ssh -T git@github.com
```

常用命令：

```powershell
git status
git add .
git commit -m "message"
git push
```

---

## 八、本地交付环境

最终交付按本地 Demo 准备，需要至少确认：

### 1. Flutter Web 本地构建

构建命令由用户本机执行：

```powershell
cd flutter_app
flutter build web --release
```

构建产物目录：

```text
flutter_app/build/web
```

### 2. 后端本地运行

后端默认以本机 Node.js 运行，必要环境变量示例：

```env
NODE_ENV=production
PORT=3000
API_PREFIX=/api/v1
AI_PROVIDER=mock 或 volcengine
VOLCENGINE_ACCESS_KEY=
VOLCENGINE_SECRET_KEY=
DATABASE_URL=
REDIS_URL=
```

### 3. 地址与 CORS

当前默认地址：

- 后端：`http://localhost:3000/api/v1`
- Flutter Web：`flutter run -d chrome`
- 如端口变化，通过 Flutter `API_BASE_URL` 编译参数覆盖。

---

## 九、推荐配置顺序

### 现在就做

1. 配置 Flutter SDK。
2. 确认 `flutter --version`、`flutter doctor -v` 可运行。
3. 如果先做 Web，确认 Chrome 出现在 `flutter devices`。

### 后端持久化前

1. 确认 Docker Desktop 可运行。
2. 准备 PostgreSQL/Redis。
3. 接入 Prisma migration 和 seed。

### 真实 AI 前

1. 开通火山引擎服务。
2. 获取 Access Key 和 Secret Key。
3. 配置 `backend/.env`。
4. 保留 Mock 降级。

### 交付前

1. 配置 Android Studio/SDK。
2. 构建 Android APK。
3. 准备 Web 和后端部署平台。
4. 配置生产环境变量。

---

## 十、快速自检清单

```powershell
node --version
npm --version
git --version
docker --version
flutter --version
flutter doctor -v
```

后端自检：

```powershell
cd backend
npm run typecheck
npm test
npm run build
```

Mock 数据自检：

```powershell
node scripts\generate_mock_data.mjs
```
## 当前 AI Provider 实现状态

- 后端已提供 `AIProvider` 抽象，识别服务通过 Provider 获取商品属性。
- `AI_PROVIDER=mock` 时使用 `MockAIProvider`，不需要密钥。
- `AI_PROVIDER=volcengine` 但密钥缺失时会降级为 Mock，并在 `GET /api/v1/health` 的 `activeAIProvider` 与 `aiProviderFallbackReason` 中体现。
- 火山引擎真实签名请求客户端尚未接入；配置真实密钥前不应把生产环境切到 `volcengine`。
