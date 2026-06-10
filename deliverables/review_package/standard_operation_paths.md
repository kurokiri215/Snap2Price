# 标准操作路径说明

本文件提供评委和演示者可直接执行的标准路径。完整环境说明见根目录 `README.md` 与 `docs/environment_setup.md`。

## 路径 A：快速 Mock 演示

适合评委快速试用，不需要 Redis 或 PostgreSQL。

### 1. 后端配置

`backend/.env` 使用：

```env
DATA_SOURCE=mock
REQUEST_GUARD_STORE=memory
AI_PROVIDER=mock
PORT=3000
API_PREFIX=/api/v1
```

### 2. 启动后端

```powershell
cd D:\AI_byte_class\backend
npm install
npm run dev
```

### 3. 健康检查

```powershell
Invoke-RestMethod http://localhost:3000/api/v1/health
```

通过标准：

- `success` 为 `True`
- `status` 为 `ok`
- `activeAIProvider` 为 `mock`
- `requestProtection.store` 为 `memory`

### 4. 启动 Flutter Web

另开一个 PowerShell：

```powershell
cd D:\AI_byte_class\flutter_app
flutter pub get
flutter run -d chrome --dart-define=API_BASE_URL=http://localhost:3000/api/v1
```

### 5. Web 端验收操作

1. 点击“选择图片”。
2. 上传 `minimum_validation_cases.md` 中指定的本地 iPhone 16 图片。
3. 点击“开始识别”。
4. 验收识别属性、商品列表、比价统计。
5. 点击建议卡片，验收筛选或排序是否生效。
6. 输入自然语言筛选，验收条件展示和结果刷新。
7. 点击商品展开详情，验收商品属性、匹配说明和模拟购物链接。

## 路径 B：生产级本地演示

适合展示 PostgreSQL 商品数据源、全文/模糊搜索、Redis 分布式请求保护。

### 1. 启动 Docker Desktop

确认 Docker 可用：

```powershell
docker info
```

### 2. 启动 PostgreSQL

首次创建：

```powershell
docker volume create ai-byte-postgres-data
docker run -d --name ai-byte-postgres `
  -e POSTGRES_PASSWORD=postgres `
  -e POSTGRES_DB=product_ai `
  -p 5432:5432 `
  -v ai-byte-postgres-data:/var/lib/postgresql/data `
  postgres:16
```

后续启动：

```powershell
docker start ai-byte-postgres
```

### 3. 启动 Redis

首次创建：

```powershell
docker volume create ai-byte-redis-data
docker run -d --name ai-byte-redis `
  -p 6379:6379 `
  -v ai-byte-redis-data:/data `
  redis:7-alpine redis-server --appendonly yes
```

后续启动：

```powershell
docker start ai-byte-redis
```

Redis 端口必须能看到 `0.0.0.0:6379->6379/tcp`：

```powershell
docker ps
```

### 4. 初始化 PostgreSQL Schema 并导入商品

```powershell
cd D:\AI_byte_class
Get-Content .\backend\sql\001_product_schema.sql | docker exec -i ai-byte-postgres psql -U postgres -d product_ai

cd D:\AI_byte_class\backend
npm run db:import:mock
```

验证商品数量：

```powershell
docker exec -it ai-byte-postgres psql -U postgres -d product_ai -c "select count(*) from products;"
```

通过标准：商品数大于 0，当前演示数据约 3620 条。

### 5. 后端配置

`backend/.env` 使用：

```env
DATA_SOURCE=postgres
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/product_ai
REQUEST_GUARD_STORE=redis
REDIS_URL=redis://localhost:6379
AI_PROVIDER=mock
PORT=3000
API_PREFIX=/api/v1
```

### 6. 启动后端并验收

```powershell
cd D:\AI_byte_class\backend
npm run dev
```

健康检查：

```powershell
Invoke-RestMethod http://localhost:3000/api/v1/health
```

通过标准：

- `requestProtection.store` 为 `redis`
- `maxConcurrentRequests` 有明确数值
- `recognitionLimitPerWindow` 与 `defaultLimitPerWindow` 有明确数值

### 7. PostgreSQL 搜索 API 验收

```powershell
$body = @{
  runtime = @{ dataSource = "postgres" }
  keywords = @("智能手机", "苹果")
  limit = 5
} | ConvertTo-Json -Depth 5

Invoke-RestMethod http://localhost:3000/api/v1/product/search `
  -Method Post `
  -ContentType "application/json" `
  -Body $body
```

通过标准：

- 返回 `success = True`
- `data.products` 有商品
- 商品包含 `title`、`price`、`store`、`image_url`、`product_url`

## 路径 C：Android 补充验收

Android 不是当前主演示入口，但可用于证明 Flutter 跨端适配。

### 模拟器连接本机后端

Android 模拟器不能使用 `localhost` 访问电脑本机后端，必须使用：

```text
http://10.0.2.2:3000/api/v1
```

启动命令：

```powershell
cd D:\AI_byte_class\flutter_app
flutter run -d <emulator-id> --dart-define=API_BASE_URL=http://10.0.2.2:3000/api/v1
```

查看设备：

```powershell
flutter devices
```

### Android 验收建议

1. 优先使用相册选择图片。
2. 拍照入口可在真机上补充验证。
3. 如果模拟器点击拍照后断联，属于模拟器/插件兼容风险，不影响 Web 主链路和后端能力验收。

## 路径 D：并发和生产级能力验收

### 1. Redis 分布式保护配置确认

```powershell
Invoke-RestMethod http://localhost:3000/api/v1/health
```

通过标准：

- `requestProtection.store = redis`
- `recognitionLimitPerWindow`、`defaultLimitPerWindow`、`maxConcurrentRequests` 可见

### 2. 限流验证

连续快速请求识别或业务接口，预期超过阈值后返回 HTTP 429，错误码为：

```text
RATE_LIMIT_EXCEEDED
```

### 3. 并发保护验证

当请求堆积超过 `MAX_CONCURRENT_REQUESTS` 时，预期返回 HTTP 503，错误码为：

```text
SERVICE_BUSY
```

本地接口较快时不一定稳定触发 503；演示时重点说明 Redis 共享限流和并发计数能力已由 health 配置暴露，并通过 Redis 模式统一管理。
