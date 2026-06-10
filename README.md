# AI 拍照识物与智能比价购物助手

面向 C 端消费者的 AI 拍照识物购物助手，目标是打通“识别 -> 检索 -> 决策”链路：用户上传或拍摄商品图片后，系统识别商品关键属性，召回相似商品，生成可执行导购建议，并支持自然语言追加筛选与跨平台比价。

## 当前能力

- 图片输入：Flutter Web / Android 支持选择图片或拍照。
- 商品识别：支持 Mock 识别和可配置 LLM 识别模式。
- 商品检索：默认基于 `data/mock_products.json` 的索引化本地数据源；也可切换 PostgreSQL 商品数据源。
- 智能建议：根据当前商品集合生成低价、官方/旗舰店、相似风格、属性筛选、高评分、热销和跨平台比价建议。
- 自然语言筛选：支持价格、品牌、颜色、评分、店铺类型等条件解析。
- 跨平台比价：展示平台最低价、均价和商品数。
- 属性修正：用户可修正识别类目、品牌、型号等属性并刷新结果。
- 高并发保护：默认单进程内存限流；可切换 Redis 做多实例共享限流和并发控制。

## 技术栈

- 客户端：Flutter
- 后端：Node.js 20 + TypeScript + Express
- AI 接入：Mock / OpenAI-compatible / Volcengine Ark / Ollama native
- 数据：本地 Mock 商品库 / PostgreSQL 可选生产数据源
- 并发：Memory 请求保护 / Redis 分布式请求保护

## 依赖安装与环境配置

第一次拉取项目后，建议先按本节完成基础环境。快速演示不需要安装 PostgreSQL 或 Redis；只有在验收“生产级数据管理”和“分布式高并发保护”时，才需要启动 Docker 里的 PostgreSQL/Redis。

### 1. 必需环境

| 依赖 | 推荐版本/用途 | 检查命令 |
|------|---------------|----------|
| Git | 获取和提交代码 | `git --version` |
| Node.js | 20.x，运行后端 | `node --version` |
| npm | 10.x，安装后端依赖 | `npm --version` |
| Flutter SDK | 3.24+，运行 Web/Android 客户端 | `flutter --version` |
| Chrome | Flutter Web 调试 | `flutter devices` |
| Android Studio/SDK | Android 模拟器或真机调试，可选 | `flutter doctor -v` |
| Docker Desktop | PostgreSQL/Redis 生产级本地演示，可选 | `docker info` |

Flutter/Dart/Android 相关命令需要在你的本机终端运行；本项目文档会给出命令，但 Codex 不直接执行 Flutter、Dart、Gradle 或 Chrome 启动命令。

### 2. 安装后端依赖

```powershell
cd D:\AI_byte_class\backend
npm install
Copy-Item .\.env.example .\.env
```

快速 Demo 推荐保持 `backend\.env` 为：

```env
DATA_SOURCE=mock
REQUEST_GUARD_STORE=memory
AI_PROVIDER=mock
PORT=3000
API_PREFIX=/api/v1
```

### 3. 安装 Flutter 依赖

```powershell
cd D:\AI_byte_class\flutter_app
flutter pub get
flutter doctor -v
flutter devices
```

Web 验收至少需要 Chrome 设备可用；Android 验收需要 Android 模拟器或真机可用。

### 4. 可选：配置 PostgreSQL 和 Redis

生产级本地演示使用 Docker Desktop 启动 PostgreSQL 16 和 Redis 7。首次配置时按后文“生产级本地演示”执行：

```powershell
docker info
docker volume create ai-byte-postgres-data
docker volume create ai-byte-redis-data
```

然后启动容器、初始化 `backend\sql\001_product_schema.sql`，并执行：

```powershell
cd D:\AI_byte_class\backend
npm run db:import:mock
```

生产级演示时 `backend\.env` 切换为：

```env
DATA_SOURCE=postgres
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/product_ai
REQUEST_GUARD_STORE=redis
REDIS_URL=redis://localhost:6379
AI_PROVIDER=mock
PORT=3000
API_PREFIX=/api/v1
```

完整环境说明见 [docs/environment_setup.md](docs/environment_setup.md)，评审交付版操作路径见 [deliverables/review_package/standard_operation_paths.md](deliverables/review_package/standard_operation_paths.md)。

## 本地启动

### 推荐运行档位

| 档位 | 配置 | 适合场景 |
|------|------|----------|
| 快速试用 | `DATA_SOURCE=mock` + `REQUEST_GUARD_STORE=memory` | 评委或首次体验，不需要 Redis/PostgreSQL |
| 分布式并发演示 | `DATA_SOURCE=mock` + `REQUEST_GUARD_STORE=redis` | 展示多实例共享限流和并发控制 |
| 生产级数据演示 | `DATA_SOURCE=postgres` + `REQUEST_GUARD_STORE=redis` | 展示 PostgreSQL 商品查询和 Redis 分布式保护 |

默认配置仍是快速试用模式。

### A. 快速 Demo：不配置 Redis/PostgreSQL

评委或首次试用时推荐先用这个模式。它只依赖 Node.js、Flutter 和本仓库内的 `data/mock_products.json`，不需要启动 Redis 或 PostgreSQL。

`backend\.env` 保持或设置为：

```env
DATA_SOURCE=mock
REQUEST_GUARD_STORE=memory
AI_PROVIDER=mock
PORT=3000
API_PREFIX=/api/v1
```

启动后端：

```powershell
cd D:\AI_byte_class\backend
npm install
npm run dev
```

启动 Flutter Web：

```powershell
cd D:\AI_byte_class\flutter_app
flutter run -d chrome --dart-define=API_BASE_URL=http://localhost:3000/api/v1
```

启动 Android 模拟器：
```powershell
cd D:\AI_byte_class\flutter_app
flutter devices
flutter run -d <emulator-id> --dart-define=API_BASE_URL=http://10.0.2.2:3000/api/v1
```

注意：Flutter Web/Windows 访问本机后端使用 `localhost`；Android 模拟器中的 `localhost` 指向模拟器自身，连接本机后端必须使用 `10.0.2.2`。

健康检查：

```powershell
Invoke-RestMethod http://localhost:3000/api/v1/health
```

期望看到 `dataSource=mock`、请求保护 `store=memory`。

### B. 生产级本地演示：PostgreSQL + Redis

该模式用于展示 PostgreSQL 商品数据源和 Redis 分布式限流/并发保护。需要 Docker Desktop 正在运行。

确认 Docker 可用：

```powershell
docker info
```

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

创建并启动 Redis。注意必须映射端口，否则后端无法连接 `localhost:6379`：

```powershell
docker volume create ai-byte-redis-data
docker run -d --name ai-byte-redis `
  -p 6379:6379 `
  -v ai-byte-redis-data:/data `
  redis:7-alpine redis-server --appendonly yes
```

如果容器已经存在，只需要启动：

```powershell
docker start ai-byte-postgres
docker start ai-byte-redis
```

如果 Redis 容器之前没有映射端口，需要删除并重建 Redis 容器，保留 volume 即可：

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

导入 Mock 商品数据到 PostgreSQL：

```powershell
cd D:\AI_byte_class\backend
npm run db:import:mock
```

`backend\.env` 设置为：

```env
DATA_SOURCE=postgres
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/product_ai
REQUEST_GUARD_STORE=redis
REDIS_URL=redis://localhost:6379
AI_PROVIDER=mock
PORT=3000
API_PREFIX=/api/v1
```

启动后端和 Flutter：

```powershell
cd D:\AI_byte_class\backend
npm run dev
```

```powershell
cd D:\AI_byte_class\flutter_app
flutter run -d chrome --dart-define=API_BASE_URL=http://localhost:3000/api/v1
```
Android 模拟器运行时使用宿主机映射地址：
```powershell
cd D:\AI_byte_class\flutter_app
flutter devices
flutter run -d <emulator-id> --dart-define=API_BASE_URL=http://10.0.2.2:3000/api/v1
```

连接检查：

```powershell
docker ps
docker exec -it ai-byte-postgres psql -U postgres -d product_ai -c "select count(*) from products;"
docker exec -it ai-byte-redis redis-cli ping
Invoke-RestMethod http://localhost:3000/api/v1/health
```

健康检查中应看到 `dataSource=postgres`、请求保护 `store=redis`。

### 后端

```powershell
cd D:\AI_byte_class\backend
npm install
npm run dev
```

健康检查：

```powershell
Invoke-RestMethod http://localhost:3000/api/v1/health
```

如果需要使用 PostgreSQL 数据源： 

```powershell
cd D:\AI_byte_class\backend
npm run db:import:mock
```

然后在 `backend\.env` 中设置：

```env
DATA_SOURCE=postgres
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/product_ai
```

### Flutter Web

Flutter 相关命令由用户本机执行：

```powershell
cd D:\AI_byte_class\flutter_app
flutter pub get
flutter run -d chrome
```

默认 API 地址为：

```text
http://localhost:3000/api/v1
```

如果本地后端不使用默认端口，可通过 `--dart-define` 指定后端地址：

```powershell
flutter build web --release --dart-define=API_BASE_URL=http://localhost:3000/api/v1
```

`API_BASE_URL` 是客户端首次启动时的默认后端地址。进入 App 后，可在 `Settings -> Configure runtime -> Backend API base URL` 中修改主 API 地址，修改后会保存到本地；后续 IP 或端口变化时不需要重新构建 Web 产物或 APK。

### Flutter Android 模拟器

Android 模拟器访问本机后端时不要使用 `localhost`，请使用 `10.0.2.2`：

```powershell
cd D:\AI_byte_class\flutter_app
flutter pub get
flutter devices
flutter run -d <emulator-id> --dart-define=API_BASE_URL=http://10.0.2.2:3000/api/v1
```

如果误用 `http://localhost:3000/api/v1`，模拟器会访问自身的 3000 端口，常见错误是 `ClientException with SocketException: Connection refused`。

### Flutter Android APK 安装包

构建 APK 时可以写入一个默认后端地址。模拟器验收推荐：

```powershell
cd D:\AI_byte_class\flutter_app
flutter build apk --release --dart-define=API_BASE_URL=http://10.0.2.2:3000/api/v1
```

真机验收推荐写入电脑局域网 IP，例如：

```powershell
flutter build apk --release --dart-define=API_BASE_URL=http://192.168.1.23:3000/api/v1
```

APK 安装后仍可在 App 内修改：打开 `Settings -> Configure runtime`，把 `Backend API base URL` 改成当前后端地址并点击 `Apply`。该配置会保存在设备本地，因此电脑 IP 变化时通常不需要重新打包。

## LLM 配置

客户端设置面板支持分别配置视觉处理和文本能力：

- Backend API base URL：主后端地址，影响识别、筛选、建议、排序等业务 API。
- 模式：`Mock` 或 `LLM`
- API format：OpenAI-compatible、Volcengine Ark、Ollama native
- Base URL、API key、模型名或 Ark EP

API key 只保存在客户端本地存储中，不写入仓库。主界面不会明文展示密钥。

## 验证命令

后端：

```powershell
cd D:\AI_byte_class\backend
npm run typecheck
npm test
npm run build
```

PostgreSQL 数据源 API 验证示例：

```powershell
Invoke-RestMethod `
  -Method Post `
  -Uri http://localhost:3000/api/v1/product/search `
  -ContentType "application/json" `
  -Body '{"category":"手机","brand":"Apple","limit":3,"runtime":{"dataSource":"postgres"}}'
```

Flutter/Dart/Gradle/Chrome 命令禁止由 Codex 直接运行，需由用户本机执行并回传结果。

## 本地 Demo

最终交付目标调整为本地 Demo：

- 后端在本机运行：`http://localhost:3000/api/v1`
- Flutter Web 在本机运行：`flutter run -d chrome`
- 评审提交提供本地启动指南、最小功能验证用例集和 3-5 分钟演示视频。
- Flutter Web/Android 仍支持 `API_BASE_URL` 编译参数作为首次启动默认值；安装或启动后也可在 App Settings 中修改 `Backend API base URL`。

详细本地交付方案见 [docs/deployment.md](docs/deployment.md)。

## 评审材料

- 项目快速上手与评审技术指南：[docs/project_review_guide.md](docs/project_review_guide.md)
- 文档索引：[docs/README.md](docs/README.md)
- 评审优化计划：[docs/review_optimization_plan.md](docs/review_optimization_plan.md)
- 演示用例：[docs/demo_cases.md](docs/demo_cases.md)
- 架构讲解：[docs/review_architecture.md](docs/review_architecture.md)
- API 示例：[docs/api_examples.md](docs/api_examples.md)
- OpenAPI 规范：[docs/openapi.yaml](docs/openapi.yaml)
- 用户待办：[docs/user_action_checklist.md](docs/user_action_checklist.md)
- 本地演示手册：[docs/demo_runbook.md](docs/demo_runbook.md)
- 项目分工说明：[docs/project_roles.md](docs/project_roles.md)
- AI Coding 总结：[docs/ai_coding_summary.md](docs/ai_coding_summary.md)

## 合规说明

- 不使用端侧 AI SDK，AI 推理均通过后端链路编排。
- 不编写电商爬虫，不绕过平台规则采集数据。
- 原始数据集和中间产物位于 `data/external/`、`data/processed/`，已被 `.gitignore` 排除。
- 真实 API key、`.env`、本地客户端配置不会提交到仓库。


## 生产级演示验收内容
1. 启动生产级演示模式

backend\.env 应该是：

DATA_SOURCE=postgres
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/product_ai
REQUEST_GUARD_STORE=redis
REDIS_URL=redis://localhost:6379
AI_PROVIDER=mock
PORT=3000
API_PREFIX=/api/v1
启动依赖和后端：

docker start ai-byte-postgres
docker start ai-byte-redis

cd D:\AI_byte_class\backend
npm run dev
检查连接：

docker ps
docker exec -it ai-byte-postgres psql -U postgres -d product_ai -c "select count(*) from products;"
docker exec -it ai-byte-redis redis-cli ping
Invoke-RestMethod http://localhost:3000/api/v1/health
预期：

PostgreSQL products 数量大于 0
Redis 返回 PONG
health 里看到 dataSource=postgres
health 里看到 request guard 的 store=redis
2. 验 PostgreSQL 商品数据源

执行一次搜索：

$body = @{
  category = "手机"
  limit = 3
  runtime = @{ dataSource = "postgres" }
} | ConvertTo-Json -Depth 5

Invoke-RestMethod `
  -Method Post `
  -Uri http://localhost:3000/api/v1/product/search `
  -ContentType "application/json" `
  -Body $body
预期：

返回 success=True
有商品结果
health 或接口返回的运行信息能证明使用的是 postgres
Flutter 页面里也能正常识别、检索、筛选
3. 验 Redis 限流

默认普通接口限制是 30 次/分钟。连续请求 35 次：

$body = @{
  category = "手机"
  limit = 1
  runtime = @{ dataSource = "postgres" }
} | ConvertTo-Json -Depth 5

1..35 | ForEach-Object {
  try {
    $r = Invoke-WebRequest `
      -Method Post `
      -Uri http://localhost:3000/api/v1/product/search `
      -ContentType "application/json" `
      -Body $body
    "$_ -> $($r.StatusCode)"
  } catch {
    "$_ -> $($_.Exception.Response.StatusCode.value__)"
  }
}
预期：

前 30 次左右返回 200
后面开始返回 429
错误含义是 RATE_LIMIT_EXCEEDED
可以再看 Redis 里是否出现限流 key：

docker exec -it ai-byte-redis redis-cli keys "ai-byte-class*"
4. 验并发保护

并发保护默认上限是 MAX_CONCURRENT_REQUESTS=64。本地接口太快时不一定稳定打出 SERVICE_BUSY，所以演示时重点看：

Invoke-RestMethod http://localhost:3000/api/v1/health
预期 health 中有：

store: redis
maxConcurrentRequests: 64
recognitionLimitPerWindow: 10
defaultLimitPerWindow: 30
windowMs: 60000
如果要做压力演示，可以并发发起 80 个请求：

$body = @{
  category = "手机"
  limit = 1
  runtime = @{ dataSource = "postgres" }
} | ConvertTo-Json -Depth 5

1..80 | ForEach-Object {
  Start-Job -ScriptBlock {
    param($body)
    try {
      $r = Invoke-WebRequest `
        -Method Post `
        -Uri http://localhost:3000/api/v1/product/search `
        -ContentType "application/json" `
        -Body $body
      $r.StatusCode
    } catch {
      $_.Exception.Response.StatusCode.value__
    }
  } -ArgumentList $body
}

Get-Job | Wait-Job | Receive-Job
Get-Job | Remove-Job
可能看到 200、429，在请求堆积明显时可能看到 503 SERVICE_BUSY。如果本机太快没有触发 503，不代表并发保护没生效，至少 Redis 限流和 health 配置要能稳定验收。

推荐最终验收口径

生产级演示通过标准：

PostgreSQL 容器运行，products 表有数据
后端 health 显示 dataSource=postgres
Redis 容器运行，redis-cli ping 返回 PONG
后端 health 显示 request guard 使用 redis
连续请求能触发 429 RATE_LIMIT_EXCEEDED
Flutter Web 在该配置下能完成识别、检索、自然语言筛选、卡片筛选/排序、属性修正闭环
