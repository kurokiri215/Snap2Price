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

## 本地启动

### 推荐运行档位

| 档位 | 配置 | 适合场景 |
|------|------|----------|
| 快速试用 | `DATA_SOURCE=mock` + `REQUEST_GUARD_STORE=memory` | 评委或首次体验，不需要 Redis/PostgreSQL |
| 分布式并发演示 | `DATA_SOURCE=mock` + `REQUEST_GUARD_STORE=redis` | 展示多实例共享限流和并发控制 |
| 生产级数据演示 | `DATA_SOURCE=postgres` + `REQUEST_GUARD_STORE=redis` | 展示 PostgreSQL 商品查询和 Redis 分布式保护 |

默认配置仍是快速试用模式。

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

## LLM 配置

客户端设置面板支持分别配置视觉处理和文本能力：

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
- Flutter Web 仍支持 `API_BASE_URL` 编译参数，但本地演示默认不需要设置。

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
