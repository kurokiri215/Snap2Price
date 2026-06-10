# 演示运行手册

> 用于本地演示 Snap2Price 的 Mock 闭环。当前版本不需要真实火山引擎密钥。

---

## 1. 前置条件

- Flutter SDK 已配置，并通过 `flutter analyze`。
- Node.js 20.x 已安装。
- Windows 已启用 Developer Mode，支持 Flutter 插件符号链接。
- 当前仓库路径：`D:\AI_byte_class`。

---

## 2. 启动后端

### 2.1 快速 Demo 模式：不配置 Redis/PostgreSQL

这是评委快速试用的推荐模式。`backend\.env` 使用：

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

健康检查：

```powershell
Invoke-RestMethod http://localhost:3000/api/v1/health
```

应看到：

```json
{
  "status": "ok",
  "aiProvider": "mock",
  "activeAIProvider": "mock"
}
```

### 2.2 生产级本地演示模式：PostgreSQL + Redis

该模式用于展示 PostgreSQL 商品数据源和 Redis 分布式请求保护。先启动 Docker Desktop，然后运行：

```powershell
docker info
docker volume create ai-byte-postgres-data
docker run -d --name ai-byte-postgres `
  -e POSTGRES_PASSWORD=postgres `
  -e POSTGRES_DB=product_ai `
  -p 5432:5432 `
  -v ai-byte-postgres-data:/var/lib/postgresql/data `
  postgres:16

docker volume create ai-byte-redis-data
docker run -d --name ai-byte-redis `
  -p 6379:6379 `
  -v ai-byte-redis-data:/data `
  redis:7-alpine redis-server --appendonly yes
```

如果容器已经创建过，后续只需：

```powershell
docker start ai-byte-postgres
docker start ai-byte-redis
```

如果 Redis 当初没有 `0.0.0.0:6379->6379/tcp` 端口映射，删除并重建 Redis 容器：

```powershell
docker stop ai-byte-redis
docker rm ai-byte-redis
docker run -d --name ai-byte-redis `
  -p 6379:6379 `
  -v ai-byte-redis-data:/data `
  redis:7-alpine redis-server --appendonly yes
```

初始化 PostgreSQL 并导入商品数据：

```powershell
cd D:\AI_byte_class
Get-Content .\backend\sql\001_product_schema.sql | docker exec -i ai-byte-postgres psql -U postgres -d product_ai

cd D:\AI_byte_class\backend
npm run db:import:mock
```

`backend\.env` 使用：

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

## 3. 启动 Flutter Web

另开一个 PowerShell：

```powershell
cd D:\AI_byte_class\flutter_app
flutter pub get
flutter analyze
flutter run -d chrome
```

### 3.1 Android 模拟器验收注意事项

Android 模拟器连接本机后端时不能使用 `localhost`，需要使用宿主机映射地址 `10.0.2.2`：

```powershell
cd D:\AI_byte_class\flutter_app
flutter run -d <emulator-id> --dart-define=API_BASE_URL=http://10.0.2.2:3000/api/v1
```

`API_BASE_URL` 只作为首次启动默认主后端地址。App 启动后可以在 `Settings -> Configure runtime -> Backend API base URL` 中修改，并持久保存到本地。

查看设备 ID：

```powershell
flutter devices
```

如果 `flutter run` 在点击“拍照”后出现 `Lost connection to device`，优先按以下方式规避：

1. Android 模拟器验收使用“选择图片/相册”入口，不使用“拍照”入口。
2. 真机验收再验证“拍照”入口。
3. 避免使用 Android 预览版或过新的模拟器镜像，建议使用稳定版 API 34/35 Google APIs 镜像。
4. 断联后重启 ADB 和模拟器：

```powershell
adb kill-server
adb start-server
flutter devices
```

本项目日志中出现的 `Implicit URI read/write grant for ImageCapture action will be discontinued` 来自 `image_picker_android` 调用系统相机 Intent 的兼容警告；它不是后端连接错误。若评审现场只使用模拟器，推荐固定使用相册图片完成识别闭环。

---

## 4. 演示路径

1. 点击“选择图片”或“拍照”。
2. 点击“开始识别”。
3. 查看识别属性、商品列表、智能建议和跨平台比价面板。
4. 点击“查看同款低价”或“热销优先”，验证商品排序和统计刷新。
5. 点击“只看官方店”或“优先看高评分”，验证列表筛选。
6. 输入自然语言筛选，例如：

```text
官方店 评分4.5以上
3000元以内
黑色 Apple
```

7. 点击识别属性中的“类目/品牌/型号”标签，输入新值并应用，验证商品重新检索。

---

## 4.1 评审演示重点

面向 PDF 课题材料中的答辩形式，5 分钟实机演示应优先展示：

1. 拍照识物：上传样例图片，展示类目、品牌、颜色、型号、置信度。
2. 导购建议：展示建议卡片，并点击“查看同款低价”或“只看官方/旗舰店”。
3. 自然语言筛选：输入“3000 元以内，评分 4.5 以上”等条件，展示列表刷新。
4. 跨平台比价：展示最低价、均价、商品数和平台分布。
5. 容错与解释：展示属性修正或检索放宽提示，说明 LLM 输出和数据检索如何协同。

最小功能验证用例集和答辩准备清单见 `docs/review_optimization_plan.md`。

---

## 5. 构建命令

Web 构建：

```powershell
cd D:\AI_byte_class\flutter_app
flutter build web --release
```

如需连接非默认本地后端地址，可指定编译参数：

```powershell
flutter build web --release --dart-define=API_BASE_URL=http://localhost:3000/api/v1
```

已验证 Web 产物路径：

```text
D:\AI_byte_class\flutter_app\build\web
```

Android APK 构建：

```powershell
cd D:\AI_byte_class\flutter_app
flutter build apk --release --dart-define=API_BASE_URL=http://10.0.2.2:3000/api/v1
```

模拟器验收可使用 `10.0.2.2`；真机验收应替换为电脑局域网 IP，例如 `http://192.168.1.23:3000/api/v1`。如果安装后后端地址变化，进入 App 的 Settings 弹窗修改 `Backend API base URL` 即可，不必重新打包。

已验证 APK 产物路径：

```text
D:\AI_byte_class\flutter_app\build\app\outputs\flutter-apk\app-release.apk
```

国内网络环境下，项目已配置：

- Gradle wrapper 使用腾讯云 Gradle 镜像。
- Android Gradle 插件、Google Maven、Maven Central 前置阿里云镜像。
- `kotlin.incremental=false`，规避 Windows 跨盘 Kotlin 增量缓存问题。

若 Flutter 引擎产物下载缓慢，建议配置：

```powershell
setx FLUTTER_STORAGE_BASE_URL "https://storage.flutter-io.cn"
$env:FLUTTER_STORAGE_BASE_URL="https://storage.flutter-io.cn"
```

当前 APK 构建有一个非阻塞警告：`image_picker_android` 使用 Kotlin Gradle Plugin。后续 Flutter 版本可能要求插件迁移到 Built-in Kotlin，升级 `image_picker` 时需要复查。

后端构建：

```powershell
cd D:\AI_byte_class\backend
npm run typecheck
npm run build
```

---

## 6. 已知限制

- 当前 AI 默认为 Mock Provider，火山引擎真实签名客户端尚未接入。
- Mock 数据来自 `data/mock_products.json`，不会访问真实电商平台，也不会执行爬虫。
- Codex 禁止直接运行 Flutter/Dart 工具链命令，包括 `flutter analyze`、`flutter run`、`flutter build`、`flutter pub get`、`flutter test`、`flutter doctor`、`dart format`、`dart analyze`、`dart pub get`、`gradlew`、Android 构建和 Chrome/GUI 启动命令。所有 Flutter 验证命令必须由用户本机执行并回传结果。
- Flutter Web/Android 的默认主后端地址来自 `API_BASE_URL` 编译参数；App 启动后可在 Settings 中修改 `Backend API base URL` 并持久保存。
