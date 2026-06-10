# AI Coding 使用总结

> 面向评审加分项：说明如何高效使用 AI 辅助编码，并通过上下文管理、约束边界和验证流程降低代码幻觉风险。

## 使用方式

本项目采用文档驱动的 AI 全栈开发流程。AI 代理每次开发前需要阅读 `docs/README.md`、`docs/ai_development_guide.md`、`docs/task_backlog.md`、`docs/development_plan.md` 以及当前任务相关专项文档；开发后同步更新任务板、设计文档和决策日志。

## 上下文管理

- 用 `AGENTS.md` 固化项目约束：技术栈、隐私边界、禁止端侧 AI SDK、禁止爬虫、禁止提交密钥。
- 用 `task_backlog.md` 维护任务状态，避免 AI 在多轮对话中偏离当前最高优先级。
- 用 `decision_log.md` 记录关键取舍，例如 SearchService、运行时 LLM 配置、数据集转换策略。
- 用专项文档拆分复杂上下文，例如 `ai_pipeline.md`、`prompt_design.md`、`runtime_config.md`、`review_optimization_plan.md`。

## 约束边界

- AI 只能在后端链路中调用，Flutter 客户端只负责采集、展示和交互。
- API key 不写入代码和仓库；客户端本地配置只在弹窗中填写，不在主界面明文展示。
- 原始数据集和中间产物被 `.gitignore` 排除，只提交转换脚本和演示用 mock 数据。
- Codex 禁止直接运行 Flutter/Dart/Gradle/Chrome 命令，避免本地工具链卡住；这些命令由用户本机执行。

## 幻觉纠偏与验证

- 所有后端请求和 LLM 输出都通过 Zod Schema 校验。
- LLM 失败时提供 Mock 或规则回退，避免演示链路中断。
- 商品推荐、比价和建议卡片必须基于当前商品集合计算，不使用硬编码价格结论。
- 引入 SearchService 做多字段召回、评分排序和逐级放宽，缓解 LLM 关键词与商品数据不完全一致的问题。
- 每次实现后执行可用的验证命令，例如 `npm run typecheck`、`npm run build`、`npm test`、Node smoke test 和 `git diff --check`。

## 典型调优案例

| 问题 | 调整 |
|------|------|
| LLM 结构化输出字段类型不稳定 | Prompt 中加入 JSON 示例，后端 normalize 兼容字符串/数组/对象差异，并统一 Schema 校验 |
| 豆包部分模型不支持 `response_format.type=json_object` | 增加 API format 适配和兼容策略，允许模型通过 Prompt 输出 JSON 后再解析 |
| 视觉识别结果过窄导致商品为空 | 将视觉属性作为软评分信号，SearchService 按品牌/型号/类目/关键词逐级放宽 |
| 前端本地旧配置导致请求 400 | 前后端都兼容旧 `apiFormat` 值并归一化为 `volcengine-ark` 等标准枚举 |
| 数据集没有 keywords 字段 | 设计多字段召回策略，从标题、类目、品牌、型号、标签和 attributes 构建可检索文本 |

## 评审表述建议

本项目不是简单调用一次视觉模型，而是把 AI 输出放入可验证的工程链路中：Prompt 约束输出结构，Schema 做边界校验，SearchService 将不稳定的自然语言线索转为数据召回和排序，最后由数据驱动建议卡片和比价统计。AI Coding 工具主要提升开发效率，但关键接口、隐私边界、失败回退和测试验证都通过文档和代码显式固化。
