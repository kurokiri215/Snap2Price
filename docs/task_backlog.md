# 任务看板

> 本文件是 AI 代理的主要执行入口。每次开发前选择最高优先级的 `Ready`/`In Progress` 任务；完成后更新状态、验证结果和下一步。

---

## 当前阶段

| 字段 | 内容 |
|------|------|
| 当前阶段 | Phase 0：项目骨架与工程约束 |
| 当前目标 | 后端 Mock P0 闭环已完成；Flutter 正在接入真实图片选择/拍照输入 |
| P0 闭环 | 图片输入 -> 后端识别 -> 商品检索 -> 商品列表 -> 建议卡片 -> 自然语言筛选 |
| 最近更新 | 2026-05-23 |

---

## 任务列表

| ID | 优先级 | 状态 | 任务 | 相关文档 | 验收要点 |
|----|--------|------|------|----------|----------|
| P0-001 | P0 | Done | 创建 `backend/` TypeScript Express 项目 | `tech_stack.md`、`api_design.md`、`project_structure.md` | 健康检查接口可启动；有 typecheck/test 脚本 |
| P0-002 | P0 | Review | 创建 `flutter_app/` Flutter 项目 | `flutter_setup.md`、`project_structure.md` | 用户本机已创建项目并通过初始 `flutter analyze`；当前新增 `http` 依赖后需重新 `flutter pub get` 与 `flutter analyze` |
| P0-003 | P0 | Done | 创建环境变量示例 | `tech_stack.md`、`deployment.md` | `.env.example` 无真实密钥，覆盖后端和 AI 配置 |
| P0-004 | P0 | Done | 建立 Mock 商品数据生成入口 | `data_design.md` | 可生成 JSON；数据格式与模型一致 |
| P1-001 | P0 | Done | 定义后端共享类型和 Schema | `data_design.md`、`api_design.md` | Product、ProductAttributes、FilterConditions、SuggestionCard 可校验 |
| P1-002 | P0 | Done | 实现 MockDataSource | `data_design.md` | 支持关键词、类目、品牌、价格、颜色筛选 |
| P1-003 | P0 | Done | 实现识别 API Mock 闭环 | `api_design.md`、`ai_pipeline.md` | `POST /api/v1/product/recognize` 返回 attributes/products/stats |
| P1-004 | P0 | Done | 实现筛选解析 API Mock/规则解析 | `api_design.md`、`prompt_design.md` | 常见中文价格、颜色、品牌条件可解析 |
| P1-005 | P0 | Done | 实现建议生成 API | `api_design.md`、`functional_requirements.md` | 返回 3-5 张可执行建议卡片 |
| P2-001 | P0 | Review | Flutter 页面骨架和 API Client | `project_structure.md`、`api_design.md` | 已实现首屏、API Client、识别结果、商品列表、建议卡片；待用户本机重新 analyze |
| P2-002 | P0 | Review | Flutter 图片输入和识别调用 | `functional_requirements.md` | 已加入图片选择/拍照、图片预览、base64 上传；待用户本机 `flutter pub get` 与 `flutter analyze` |
| P2-003 | P0 | Review | Flutter 商品列表和建议卡片 | `functional_requirements.md` | 后端排序 API 已完成；建议卡片已支持点击触发排序/店铺筛选，待用户本机 `flutter analyze` 验证 |
| P4-001 | P0 | Review | 自然语言筛选前后端联调 | `ai_pipeline.md`、`prompt_design.md` | 前端已携带识别上下文调用筛选 API；后端已应用价格、颜色、品牌、评分、店铺类型筛选，待用户本机 `flutter analyze` 验证 |
| P5-001 | P0 | Review | 建议卡片策略引擎 | `ai_pipeline.md`、`api_design.md` | 后端建议生成已改为策略列表；支持低价、官方店、热销、高评分、跨平台比价候选，待用户本机 `flutter analyze` 验证 |
| P3-001 | P0 | Review | 火山引擎 AI Provider | `tech_stack.md`、`ai_pipeline.md` | 已新增 AIProvider 抽象、MockAIProvider、VolcengineProvider 占位和健康检查降级信息；真实签名客户端待密钥和模型端点确认 |
| P6-001 | P1 | Review | 跨平台比价统计 | `functional_requirements.md` | 后端 stats 已返回各平台数量、最低价、均价；Flutter 已展示跨平台比价面板，待用户本机 `flutter analyze` 验证 |
| P6-002 | P1 | Review | 属性修正流程 | `functional_requirements.md`、`api_design.md` | 后端已新增 `POST /api/v1/product/correct`；Flutter 识别属性可点击修正并重新检索，待用户本机 `flutter analyze` 验证 |
| P7-001 | P1 | Planned | Web/APK/后端交付 | `deployment.md` | 构建产物和部署步骤可复现 |

---

## 阻塞项

| ID | 阻塞内容 | 影响 | 解除条件 |
|----|----------|------|----------|
| B-001 | Flutter 运行命令在 Codex 沙箱中会卡住工具链探测 | Codex 不能稳定执行 `flutter analyze/run` | 用户本机执行 Flutter 命令，或后续权限审批可放行 Flutter |
| B-002 | 火山引擎密钥未配置 | 不能调用真实 AI | 先使用 Mock Provider；后续由环境变量提供密钥 |
| B-003 | Codex 沙箱运行 Flutter 受限 | 不能由 Codex 直接验证 Flutter UI | 用户本机运行 `flutter pub get`、`flutter analyze`、`flutter run -d chrome` |

---

## 最近完成

| 日期 | 任务 | 验证 | 说明 |
|------|------|------|------|
| 2026-05-23 | 文档评审与 AI 开发协议补充 | 文档检查 | 新增 AI 工作协议、任务看板、验收清单、决策记录 |
| 2026-05-23 | P0-001 后端 TypeScript Express 骨架 | `npm run typecheck`、`npm test`、`npm run build` 通过 | 新增健康检查接口、统一响应、错误处理、测试脚本 |
| 2026-05-23 | P0-003 环境变量示例 | 文件检查 | 新增根目录和后端 `.env.example`，无真实密钥 |
| 2026-05-23 | P0-004 Mock 商品数据生成入口 | `node scripts\generate_mock_data.mjs` 通过 | 生成 120 条商品，覆盖 3 个平台和 6 个类目 |
| 2026-05-23 | P1-001 至 P1-005 后端 Mock P0 闭环 | `npm run typecheck`、`npm test` 通过 | 新增识别、搜索、筛选解析、建议卡片接口 |
| 2026-05-23 | P0-002 Flutter 项目创建 | 用户本机 `flutter analyze` 通过 | `flutter_app/` 已创建 |
| 2026-05-23 | P2-001 Flutter Mock API 首屏 | `dart format flutter_app\lib\main.dart` 通过 | 新增识别、筛选、商品列表、建议卡片界面；待本机 `flutter pub get` 和 `flutter analyze` |
| 2026-05-24 | P2-002 Flutter 图片输入 | `dart format flutter_app\lib\main.dart` 通过 | 替换文本框为选择图片/拍照入口，待本机 `flutter pub get` 和 `flutter analyze` |
| 2026-05-24 | 后端商品排序 API | `npm run typecheck`、`npm run build`、Node smoke test 通过 | 新增 `POST /api/v1/product/sort`，支持价格、销量、评分、综合排序 |
| 2026-05-24 | P2-003 Flutter 建议卡片联动 | `dart format flutter_app\lib\main.dart` 通过；Codex 沙箱 `dart analyze` 因 Windows 进程权限受限失败 | 建议卡片可点击触发后端排序或本地官方店筛选，待用户本机执行 `flutter analyze` |
| 2026-05-24 | P4-001 自然语言筛选联调 | `npm run typecheck`、`npm run build`、Node smoke test 通过；待用户本机 `flutter analyze` | 筛选请求携带识别上下文；后端搜索支持评分和店铺类型条件 |
| 2026-05-24 | P5-001 建议卡片策略引擎 | `npm run typecheck`、`npm run build`、Node smoke test 通过；待用户本机 `flutter analyze` | 后端建议生成拆分为独立策略，并新增高评分与跨平台候选 |
| 2026-05-24 | P3-001 AI Provider 抽象 | `npm run typecheck`、`npm run build`、Node smoke test 通过 | 识别服务改为依赖 AIProvider；无密钥时保持 Mock 降级 |
| 2026-05-24 | P6-001 跨平台比价统计 | `npm run typecheck`、`npm run build`、Node smoke test 通过；待用户本机 `flutter analyze` | 后端新增平台统计，Flutter 展示最低价、均价、商品数和平台价差 |
| 2026-05-24 | P6-002 属性修正流程 | `npm run typecheck`、`npm run build`、Node smoke test 通过；待用户本机 `flutter analyze` | 识别属性支持点击修正，修正后重新检索商品并刷新建议与统计 |

---

## 下一步建议

1. 用户在 `flutter_app/` 执行 `flutter analyze`，验证属性修正 UI 改动。
2. 启动后端：`cd backend && npm run dev`。
3. 用户在 `flutter_app/` 执行 `flutter run -d chrome`，点击识别属性中的类目、品牌、型号标签，验证修正后商品列表、建议卡片和比价统计同步刷新。
