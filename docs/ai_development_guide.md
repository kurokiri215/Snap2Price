# AI 开发工作协议

> 本文定义 AI 代理如何基于文档自主推进本项目。后续开发时，文档是任务来源、接口契约和验收依据。

---

## 开工前必读

每次开始一个任务前，按顺序阅读：

1. `AGENTS.md`
2. `docs/README.md`
3. `docs/task_backlog.md`
4. `docs/development_plan.md`
5. 当前任务引用的专项文档
6. `docs/acceptance_checklist.md`

如果文档与代码冲突，优先相信代码现状，但必须同步修正文档或在回复中说明未能更新的原因。

---

## 单次工作循环

1. **定位任务**：从 `task_backlog.md` 选择最高优先级的 `Ready` 或 `In Progress` 任务。
2. **确认契约**：阅读 API、数据、AI、Flutter 相关文档，明确输入、输出、错误态和验收标准。
3. **小步实现**：优先完成一个可运行切片，避免一次性铺开过多模块。
4. **验证结果**：运行最贴近改动的测试、类型检查、静态分析或构建。
5. **更新文档**：同步任务状态、设计文档、决策记录。
6. **汇报结果**：说明完成内容、验证命令和剩余风险。

---

## 文档更新规则

| 变更类型 | 必须更新 |
|---------|----------|
| 新增/调整目录 | `project_structure.md` |
| 新增/调整 API | `api_design.md`、`acceptance_checklist.md` |
| 新增/调整数据模型 | `data_design.md`、Prisma Schema、Mock 数据说明 |
| 新增/调整 AI Prompt | `prompt_design.md`、`ai_pipeline.md` |
| 新增/调整功能范围 | `functional_requirements.md`、`task_backlog.md` |
| 新增/调整部署方式 | `deployment.md` |
| 阶段完成或计划变化 | `development_plan.md`、`task_backlog.md` |
| 架构性取舍 | `decision_log.md` |

文档不得只记录愿景，也要记录当前状态。未完成内容使用 `Planned`、`Blocked` 或 `Deferred` 标记。

---

## 任务状态定义

| 状态 | 含义 |
|------|------|
| `Planned` | 已规划，但依赖或时机未到 |
| `Ready` | 信息足够，可以直接开始 |
| `In Progress` | 正在开发 |
| `Blocked` | 有明确阻塞，需说明原因和解除条件 |
| `Review` | 已实现，等待验证或人工检查 |
| `Done` | 已实现、已验证、文档已更新 |
| `Deferred` | 暂缓，不影响当前 P0 闭环 |

---

## 技术边界

- Flutter 不实现端侧 AI，只负责图片采集、压缩、上传、状态管理和展示。
- 后端封装所有 AI 调用、Prompt、Schema 校验、重试和降级。
- 电商数据以 Mock 数据为主，真实平台 API 只做合法接口预留，不写爬虫。
- 所有密钥从环境变量读取，禁止写入代码、文档示例值或测试快照。
- Mock 模式必须可用，便于无密钥环境下演示和测试。

---

## AI 调用实现要求

后端 AI 模块至少包含以下能力：

- `AIProvider` 抽象接口，支持 `mock` 和 `volcengine`。
- Prompt 模板与 JSON Schema 分离，便于版本管理。
- LLM/VLM 输出必须经过 Schema 校验。
- 校验失败时先尝试修复或重试，仍失败则返回友好错误或 Mock 降级。
- 日志记录请求 ID、provider、耗时、成功/失败原因，不记录密钥和完整图片 base64。

---

## API 实现要求

- 所有接口返回统一格式：`{ success: true, data }` 或 `{ success: false, error }`。
- 请求参数必须校验，错误使用稳定错误码。
- API 变更必须同步 `api_design.md`。
- 先提供 Mock 可运行闭环，再替换真实 AI/数据库实现。

---

## 前端实现要求

- 首页直接进入可用体验，不做纯宣传落地页。
- Web 环境支持上传图片，Android 环境支持拍照或选择图片。
- 所有远程调用都有 loading、error、empty 状态。
- 商品列表必须能展示价格、平台、店铺类型、销量、评分。
- 自然语言筛选条件必须可见，且可以清除或移除。

---

## 验证要求

按改动范围选择最小但有效的验证：

- 后端类型或服务改动：运行 typecheck 和相关测试。
- API 改动：运行 API smoke test 或手工 curl 验证。
- Flutter UI 改动：Codex 不直接运行 Flutter/Dart 工具链命令；由用户本机运行静态分析、格式化、启动或构建命令，并把结果反馈给 Codex 记录。
- 数据生成改动：验证 JSON 格式、数量、平台/类目分布。
- Prompt/AI 改动：至少用固定样例验证 JSON 输出结构。

### Flutter/Dart 命令执行边界

在当前 Windows 工作区中，Flutter/Dart 工具链命令容易因 Flutter lock、进程权限、依赖下载或浏览器启动卡住。为避免阻塞开发线程，Codex 必须遵守以下要求：

- 禁止由 Codex 直接执行 `flutter analyze`、`flutter run`、`flutter build`、`flutter pub get`、`flutter test`、`flutter doctor`。
- 禁止由 Codex 直接执行 `dart format`、`dart analyze`、`dart pub get` 等作用于 `flutter_app/` 的 Dart 工具链命令。
- 禁止由 Codex 直接执行 `gradlew`、Android 构建、Chrome 启动或任何会间接触发 Flutter 工具链的命令。
- Flutter 相关验证必须写明需要用户在本机执行的命令，并在用户回传结果后更新任务看板。
- Codex 只能使用轻量文件检查命令审阅 Flutter 改动，例如 `git diff`、`rg`、`Get-Content`、`Select-String`。

如果因环境缺失无法验证，必须记录具体原因和下一步验证方式。
