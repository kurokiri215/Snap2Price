# 开发计划

> 本计划用于指导 AI 代理按文档自主推进全栈开发。它不是固定日程表，而是“可执行阶段计划”：每个阶段都要求形成可运行、可验证、可继续迭代的成果。

---

## 总原则

- 优先交付 P0 闭环，再补 P1 体验。
- 每个阶段都必须能运行、能验证、能回退。
- 模拟数据优先，真实平台 API 只预留适配器，不写爬虫。
- 所有 AI 计算放在后端云端调用链中，Flutter 只负责采集、展示和交互。
- 密钥只允许通过环境变量读取，提交 `.env.example`，不提交真实 `.env`。
- 代码变更后同步更新相关设计文档和 [task_backlog.md](task_backlog.md)。

---

## 阶段路线

| 阶段 | 目标 | 主要交付物 | 状态 |
|-----|------|------------|------|
| Phase 0 | 项目骨架与工程约束 | `flutter_app/`、`backend/`、基础 README、`.env.example` | Review |
| Phase 1 | 后端 Mock 闭环 | Express API、Mock AI、Mock 商品检索、测试数据 | Done |
| Phase 2 | Flutter 可演示前端 | 首页、图片上传/拍照入口、识别结果、商品列表 | In Progress |
| Phase 3 | P0 AI 能力 | 火山引擎客户端、Prompt、Schema 校验、失败降级 | Planned |
| Phase 4 | 自然语言筛选 | 筛选解析 API、筛选状态、Flutter 输入交互 | Planned |
| Phase 5 | 智能建议卡片 | 建议生成服务、卡片 UI、点击后执行排序/筛选 | Planned |
| Phase 6 | P1 完善 | 跨平台比价、属性修正、排序、体验优化 | Planned |
| Phase 7 | 交付 | Web 构建、Android APK、部署说明、演示脚本 | Planned |

---

## Phase 0：项目骨架与工程约束

### 目标

创建可独立运行的 Flutter + Node.js monorepo 骨架，并固化后续 AI 代理可遵循的工程边界。

### 任务

| ID | 任务 | 验收 |
|----|------|------|
| P0-001 | 创建 `backend/` TypeScript Express 项目 | `npm run dev` 可启动健康检查接口 |
| P0-002 | 创建 `flutter_app/` Flutter 项目 | `flutter run -d chrome` 可打开首页 |
| P0-003 | 创建根目录 `.env.example` 和后端 `.env.example` | 包含火山引擎、数据库、端口配置，无真实密钥 |
| P0-004 | 建立基础 lint/test/build 脚本 | 后端至少有 `typecheck`/`test`，Flutter 至少可 `flutter analyze` |
| P0-005 | 更新项目结构文档 | `project_structure.md` 与真实目录一致 |

### 当前进展

| 任务 | 状态 | 说明 |
|------|------|------|
| P0-001 | Done | 已创建 `backend/` TypeScript Express 项目，包含健康检查、统一响应、错误处理、测试和构建脚本 |
| P0-002 | Review | `flutter_app/` 已由用户本机创建，初始 `flutter analyze` 已通过；当前接入 Mock API 后待复验 |
| P0-003 | Done | 已创建根目录和后端 `.env.example`，无真实密钥 |
| P0-004 | Done | 已创建 `scripts/generate_mock_data.mjs` 并生成 `data/mock_products.json` |
| P0-005 | In Progress | 已补充当前实际结构说明，后续 Flutter 创建后继续更新 |

---

## Phase 1：后端 Mock 闭环

### 目标

在不依赖真实 AI 和数据库的情况下，先打通后端核心 API。

### 任务

| ID | 任务 | 验收 |
|----|------|------|
| P1-001 | 定义共享类型和 Zod Schema | 商品、属性、筛选、建议类型可复用 |
| P1-002 | 生成 `data/mock_products.json` | 至少 100 条商品，覆盖 3 个平台和 3 个类目 |
| P1-003 | 实现 MockDataSource | 支持关键词、类目、品牌、价格、颜色筛选 |
| P1-004 | 实现 `POST /api/v1/product/recognize` Mock 流程 | 输入图片 base64，返回 attributes/products/stats |
| P1-005 | 实现 `POST /api/v1/filter/parse` Mock/规则解析 | 支持价格、颜色、品牌、评分等常见中文表达 |
| P1-006 | 实现 `POST /api/v1/suggestion/generate` | 返回 3-5 张建议卡片 |
| P1-007 | 补充单元测试和 API smoke test | 核心服务测试通过 |

---

## Phase 2：Flutter 可演示前端

### 目标

前端连接后端 Mock API，形成可操作演示流程。

### 任务

| ID | 任务 | 验收 |
|----|------|------|
| P2-001 | 搭建 Flutter 页面结构和主题 | 首页、识别页、商品列表页可导航 |
| P2-002 | 实现图片选择/拍照入口 | Web 可上传图片，Android 可拍照或选择图片 |
| P2-003 | 封装 API Client | 能调用后端识别、筛选、建议接口 |
| P2-004 | 展示识别属性和置信度 | 低置信度有可见提示 |
| P2-005 | 展示商品列表和排序入口 | 价格、平台、店铺、销量、评分可见 |
| P2-006 | 展示建议卡片 | 点击卡片能触发排序或筛选 |

---

## Phase 3：P0 AI 能力

### 目标

把 Mock AI 替换为可配置的火山引擎云端调用，并保留 Mock 降级。

### 任务

| ID | 任务 | 验收 |
|----|------|------|
| P3-001 | 实现 AI Client 接口 | 支持 `mock` 与 `volcengine` provider |
| P3-002 | 实现 VLM 商品识别 Prompt | 输出符合 `ProductAttributes` Schema |
| P3-003 | 实现 LLM 筛选解析 Prompt | 输出符合 `FilterConditions` Schema |
| P3-004 | 实现 LLM 建议卡片 Prompt | 输出符合 `SuggestionCard[]` Schema |
| P3-005 | 加入 JSON 校验、修复、重试、降级 | AI 异常时返回可理解错误或 Mock 结果 |

---

## Phase 4：自然语言筛选

### 目标

用户可以用中文描述偏好，并叠加到当前商品结果。

### 任务

| ID | 任务 | 验收 |
|----|------|------|
| P4-001 | 后端维护 session 当前筛选状态 | 同一 session 可连续筛选 |
| P4-002 | 支持清除筛选、追加筛选 | “清除筛选”“再便宜一点”等表达可处理 |
| P4-003 | Flutter 增加筛选输入框和条件标签 | 条件可见、可移除 |
| P4-004 | 筛选后刷新商品列表和统计 | 总数、平台统计同步更新 |

---

## Phase 5：智能建议卡片

### 目标

根据商品结果和用户行为生成有上下文的操作建议。

### 任务

| ID | 任务 | 验收 |
|----|------|------|
| P5-001 | 定义建议动作执行器 | `sort`、`filter`、`search` 可统一执行 |
| P5-002 | 后端建议生成结合价格/平台/店铺统计 | 描述中包含真实统计数据 |
| P5-003 | Flutter 卡片点击联动列表 | 点击后视觉状态和结果更新 |

---

## Phase 6：P1 完善

### 目标

补齐比价、属性修正和体验细节，提升演示完整度。

### 任务

| ID | 任务 | 验收 |
|----|------|------|
| P6-001 | 实现跨平台比价统计 | 每个平台最低价、均价、数量可见 |
| P6-002 | 实现属性修正 | 用户修正品牌/颜色/型号后重新检索 |
| P6-003 | 优化空状态、错误态、加载态 | 关键路径无空白页 |
| P6-004 | 增加端到端演示脚本 | 从上传图片到筛选建议完整可走 |

---

## Phase 7：交付

### 目标

形成比赛提交所需的 Web、APK、部署文档和演示材料。

### 任务

| ID | 任务 | 验收 |
|----|------|------|
| P7-001 | Flutter Web 构建 | `build/web` 可部署 |
| P7-002 | Android APK 构建 | 生成可安装 APK |
| P7-003 | 后端 Docker 化 | 本地容器可启动服务 |
| P7-004 | 更新部署文档 | 记录环境变量、构建命令、部署步骤 |
| P7-005 | 准备演示说明 | 3-5 分钟演示路径明确 |

---

## 每次迭代完成定义

一次 AI 开发迭代只有同时满足以下条件才算完成：

- 代码实现与任务目标一致。
- 相关测试、类型检查或构建命令已运行，并记录结果。
- 相关设计文档已更新。
- `task_backlog.md` 中任务状态已更新。
- 如有架构/API/数据模型变化，已追加到 `decision_log.md`。
- 回复中说明完成内容、验证结果、未解决风险。
