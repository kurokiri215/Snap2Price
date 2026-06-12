# 文档中心

> AI 拍照识物与智能比价购物助手 - 面向“文档驱动的 AI 全栈开发”的项目入口。

---

## 使用方式

后续任何 AI 代理开始工作前，先按顺序阅读：

1. [AI 开发工作协议](ai_development_guide.md)
2. [任务看板](task_backlog.md)
3. [开发计划](development_plan.md)
4. 与当前任务相关的设计文档
5. [验收清单](acceptance_checklist.md)

完成一次开发后，必须同步更新：

- [任务看板](task_backlog.md)：更新任务状态、下一步、阻塞项。
- [决策记录](decision_log.md)：记录影响架构、接口、数据模型、AI 流程的决定。
- 被实现内容对应的设计文档：让文档反映真实代码，而不是停留在设想。

---

## 文档地图

| 文档 | 用途 | 何时阅读/更新 |
|-----|------|---------------|
| [ai_development_guide.md](ai_development_guide.md) | AI 自主开发规则、工作循环、文档维护协议 | 每次开工前必读；流程变化时更新 |
| [task_backlog.md](task_backlog.md) | 当前阶段、任务拆分、状态、下一步 | 每次开发前后必读必改 |
| [acceptance_checklist.md](acceptance_checklist.md) | 功能、接口、AI、安全、交付验收标准 | 每个任务完成前检查 |
| [decision_log.md](decision_log.md) | 架构和产品决策记录 | 有重要取舍时追加 |
| [environment_setup.md](environment_setup.md) | 项目完整环境配置总览 | 配置本地/AI/数据库/部署环境时阅读 |
| [tech_stack.md](tech_stack.md) | 技术栈与版本选择 | 初始化、依赖升级时更新 |
| [architecture.md](architecture.md) | 系统架构、分层设计、数据流 | 跨模块改动时更新 |
| [project_structure.md](project_structure.md) | 目录结构约定 | 新增目录或模块时更新 |
| [ai_pipeline.md](ai_pipeline.md) | VLM/LLM 编排、容错、上下文 | AI 调用和编排变化时更新 |
| [prompt_design.md](prompt_design.md) | Prompt 模板、输入输出约束 | Prompt 或 Schema 变化时更新 |
| [data_design.md](data_design.md) | 数据模型、模拟数据、数据源适配 | Prisma/Mock 数据变化时更新 |
| [商品数据结构与检索筛选链路说明.md](商品数据结构与检索筛选链路说明.md) | 商品字段来源、规则推断、检索筛选链路 | 讲解商品数据、召回、硬过滤和软评分时阅读 |
| [api_design.md](api_design.md) | REST API 端点、请求响应、错误码 | 接口实现或变更时更新 |
| [functional_requirements.md](functional_requirements.md) | 功能需求、优先级、体验指标 | 产品范围变化时更新 |
| [development_plan.md](development_plan.md) | 阶段计划、里程碑、执行顺序 | 阶段完成或计划调整时更新 |
| [deployment.md](deployment.md) | Web、后端、APK 部署方案 | 部署方式变化时更新 |
| [flutter_setup.md](flutter_setup.md) | Flutter 环境配置 | 环境依赖变化时更新 |
| [demo_runbook.md](demo_runbook.md) | 本地 Mock 演示启动、验证和构建步骤 | 演示流程或构建方式变化时更新 |
| [runtime_config.md](runtime_config.md) | 本地运行时配置、Mock/LLM 双模式、结构化输出与回退策略 | AI Provider、前端设置面板、数据源配置变化时更新 |
| [review_optimization_plan.md](review_optimization_plan.md) | 比赛评审标准映射、交付物清单、答辩准备和 Phase 8 执行顺序 | 面向评审收口、演示材料或提交要求变化时更新 |
| [project_review_guide.md](project_review_guide.md) | 项目快速上手、核心与拓展边界、模块划分、架构、AI 编排、Prompt 和评审问答 | 首次接手项目、答辩准备或整体设计变化时更新 |
| [module_architecture_guide.md](module_architecture_guide.md) | 系统模块划分、工程分层、核心服务职责和扩展路径 | 学习整体架构、准备答辩或解释工程设计时阅读 |
| [filter_and_suggestion_card_design.md](filter_and_suggestion_card_design.md) | 自然语言筛选、建议卡片生成/执行、状态模型和新增卡片方法 | 调整筛选逻辑、建议卡片或讲解可扩展设计时阅读 |
| [codebase_map.md](codebase_map.md) | 真实文件结构、目录职责、主要代码文件功能和读代码顺序 | 第一次读代码、交接项目或定位实现文件时阅读 |
| [demo_cases.md](demo_cases.md) | 最小功能验证用例集、样例图片、演示脚本和失败兜底 | 固定评审演示样例或调整演示路径时更新 |
| [review_architecture.md](review_architecture.md) | 评审讲解用系统总览图、主链路数据流、筛选链路和扩展点 | 答辩架构讲解或模块边界变化时更新 |
| [api_examples.md](api_examples.md) | 评审快速理解用 API 请求/响应示例 | 接口字段或演示请求变化时更新 |
| [openapi.yaml](openapi.yaml) | OpenAPI 3.0 API 规范，便于评审或工具导入 | API 路径、请求或响应结构变化时更新 |
| [project_roles.md](project_roles.md) | 个人项目分工说明与评审口径 | 团队成员或模块职责变化时更新 |
| [ai_coding_summary.md](ai_coding_summary.md) | AI Coding 使用方式、上下文管理、约束边界和幻觉纠偏实践 | 总结 AI 辅助开发经验或答辩材料时更新 |
| [user_action_checklist.md](user_action_checklist.md) | 需要用户本机参与的验证、演示视频和最终提交事项 | 本地演示流程或最终提交要求变化时更新 |

---

## 交付产物目录

评审快速验收材料已单独收敛到根目录 `deliverables/review_package/`：

| 文件 | 内容 |
|-----|------|
| `README.md` | 交付包入口、阅读顺序和验收核心链路 |
| `minimum_validation_cases.md` | 最小功能验证用例集、样例图片、标准操作和预期结果 |
| `standard_operation_paths.md` | 快速 Mock、PostgreSQL + Redis、Android 补充验收和并发验收路径 |
| `project_roles.md` | 项目分工说明 |
| `architecture_design.md` | 图文结合的系统架构、数据流与模块边界 |
| `api_specification.md` / `openapi.yaml` | API 说明文档与 OpenAPI 规范 |
| `mock_data_documentation.md` | 商品模拟数据来源、字段、规模和模拟边界 |
| `ai_usage_summary.md` | AI 工具使用、上下文管理、幻觉纠偏和编码调优案例 |

---

## 当前开发目标

当前项目同时保留两种演示路径：

| 路径 | 配置 | 说明 |
|------|------|------|
| 快速本地 Demo | `DATA_SOURCE=mock`、`REQUEST_GUARD_STORE=memory` | 无需 Redis/PostgreSQL，适合评委快速试用 |
| 生产级本机演示 | `DATA_SOURCE=postgres`、`REQUEST_GUARD_STORE=redis` | 展示 PostgreSQL 商品数据源和 Redis 分布式请求保护 |

核心 P0/P1 闭环：

```text
Flutter 拍照/上传图片
  -> Node.js 接收图片
  -> 云端 AI 或 Mock AI 识别商品属性
  -> Mock 或 PostgreSQL 商品数据检索
  -> 商品列表展示
  -> 智能建议卡片
  -> 自然语言筛选
```

可交付版本允许使用 Mock AI 和 Mock 数据快速演示；生产级演示可开启 Redis 和 PostgreSQL。代码必须保留火山引擎云端 AI 接口，不得实现端侧 AI，不得编写电商爬虫，不得硬编码密钥。

---

## 推荐 AI 工作流

1. 阅读 `task_backlog.md`，选择第一个 `Ready` 或 `In Progress` 的最高优先级任务。
2. 阅读该任务引用的设计文档，确认输入、输出、验收标准。
3. 实现最小可验证切片，优先打通端到端链路。
4. 运行对应测试、构建或静态检查。
5. 更新任务状态、设计文档和决策记录。
6. 在回复中说明完成内容、验证结果、剩余风险。
