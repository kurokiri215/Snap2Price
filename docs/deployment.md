# 本地交付方案

> 最新决策：不再准备线上 Demo，最终以清晰的本地环境搭建与启动指南、可运行源码、演示视频和验证用例集完成评审交付。

---

## 一、交付目标

| 目标 | 说明 |
|------|------|
| 本地 Demo | 评委可按文档在本地启动后端和 Flutter Web |
| 演示视频 | 录制 3-5 分钟产品亮点视频 |
| 源码与文档 | 提供完整源码、README、架构、API、AI Pipeline 和评审材料 |
| Android APK | 可选提供已构建 APK，方便移动端体验 |

---

## 二、本地运行架构

```text
Flutter Web / Android
  -> http://localhost:3000/api/v1
  -> Node.js Express backend
  -> data/mock_products.json
  -> Mock AI 或用户本地填写的 LLM API 配置
```

当前默认 API 地址：

```text
http://localhost:3000/api/v1
```

Flutter Web/Android 已支持 `API_BASE_URL` 编译参数，用作客户端首次启动的默认主后端地址。App 启动后也可以在 `Settings -> Configure runtime -> Backend API base URL` 中修改并持久保存，因此本机 IP 变化时通常不需要重新打包。

---

## 三、后端启动

```powershell
cd D:\AI_byte_class\backend
npm install
npm run dev
```

健康检查：

```powershell
Invoke-RestMethod http://localhost:3000/api/v1/health
```

生产模式本地验证：

```powershell
cd D:\AI_byte_class\backend
npm run build
npm start
```

`npm start` 启动入口为：

```text
backend/dist/src/index.js
```

---

## 四、Flutter Web 本地演示

由用户本机执行：

```powershell
cd D:\AI_byte_class\flutter_app
flutter pub get
flutter run -d chrome
```

如果需要构建本地 Web 产物：

```powershell
flutter build web --release --dart-define=API_BASE_URL=http://localhost:3000/api/v1
```

已验证 Web 产物路径：

```text
D:\AI_byte_class\flutter_app\build\web
```

---

## 五、Android APK 构建

模拟器验收构建：

```powershell
cd D:\AI_byte_class\flutter_app
flutter build apk --release --dart-define=API_BASE_URL=http://10.0.2.2:3000/api/v1
```

真机验收构建时，把地址替换为电脑局域网 IP：

```powershell
flutter build apk --release --dart-define=API_BASE_URL=http://192.168.1.23:3000/api/v1
```

安装后如果后端地址变化，进入 App 的 Settings 弹窗修改 `Backend API base URL` 并点击 `Apply`，配置会保存到设备本地。

产物路径：

```text
D:\AI_byte_class\flutter_app\build\app\outputs\flutter-apk\app-release.apk
```

---

## 六、演示材料

评审提交建议包含：

- 根目录 `README.md`
- 本地演示手册：`docs/demo_runbook.md`
- 最小功能验证用例集：`docs/demo_cases.md`
- 评审优化计划：`docs/review_optimization_plan.md`
- 架构讲解：`docs/review_architecture.md`
- API 示例：`docs/api_examples.md`
- OpenAPI 规范：`docs/openapi.yaml`
- 项目分工说明：`docs/project_roles.md`
- AI Coding 总结：`docs/ai_coding_summary.md`
- 3-5 分钟演示视频

---

## 七、本地交付检查清单

提交前：

- [ ] 后端 `npm run typecheck` 通过。
- [ ] 后端 `npm test` 通过。
- [ ] 后端 `npm run build` 通过。
- [ ] 用户本机 `flutter analyze` 通过。
- [ ] 用户本机 `flutter build web --release` 通过。
- [ ] 如提供 APK，用户本机 `flutter build apk --release` 通过。
- [ ] 按 `docs/demo_cases.md` 完成一轮端到端手工演示。
- [ ] 录制 3-5 分钟演示视频。
- [ ] `.env`、API key、本地客户端配置未提交。
- [ ] `data/external/`、`data/processed/` 未提交。

---

## 八、已知限制说明

- 当前商品数据为 Mock/公开样例数据集转换结果，不代表真实电商实时价格。
- 不进行电商爬虫或绕过平台规则的数据采集。
- 真实 LLM 调用需要用户在客户端本地配置 API key、Base URL 和模型名/EP。
- 若评委无法配置真实 LLM，可使用 Mock 模式完整验证主链路。

---

## 九、性能与并发说明

本地 Demo 默认运行单进程 Node.js 后端，已提供基础请求保护：

- 图片识别接口默认 10 次/分钟/IP。
- 普通业务接口默认 30 次/分钟/IP/路径。
- 最大并发请求默认 64。
- 请求体限制为 8MB，避免超大图片 base64 直接压垮服务。

默认 `REQUEST_GUARD_STORE=memory`，适合本地评审演示和轻量压测。若未来恢复线上部署或接入真实用户，可以配置：

```env
REQUEST_GUARD_STORE=redis
REDIS_URL=redis://localhost:6379
REQUEST_GUARD_REDIS_PREFIX=ai-byte-class
```

此时多个后端实例会通过 Redis 共享速率限制和并发计数，避免每个进程各自计数导致总流量超过预期。

商品生产库建表脚本位于：

```text
backend/sql/001_product_schema.sql
```

该脚本包含 `products`、`recognition_sessions`、组合索引、JSONB 索引、`tsvector` 全文检索索引和 `pg_trgm` 模糊搜索索引。当前后端默认仍读取 `data/mock_products.json`；如需切换 PostgreSQL，先重新执行 schema 脚本，再运行 `npm run db:import:mock` 导入演示商品，最后设置 `DATA_SOURCE=postgres` 或在请求体中传入 `runtime.dataSource=postgres`。
