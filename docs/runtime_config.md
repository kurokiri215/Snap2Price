# 运行时配置与本地 LLM 模式

> 记录本地演示阶段的数据源、视觉处理、文本 LLM 配置方式。当前目标是保留 Mock 闭环，同时允许接入 OpenAI-compatible 本地或私有 LLM 服务。

## 配置范围

客户端现在有两类地址配置：

- `Backend API base URL`：Flutter 调用 Node.js 后端的主 API 地址，例如 `http://localhost:3000/api/v1`、`http://10.0.2.2:3000/api/v1` 或电脑局域网 IP。该值由 `API_BASE_URL` 编译参数提供首次默认值，也可以在 App 设置弹窗中修改并持久保存。
- LLM `baseUrl`：后端调用视觉或文本模型服务时使用的模型服务地址，例如 Volcengine Ark、OpenAI-compatible 服务或 Ollama。

两者作用不同：主 API 地址只在 Flutter 客户端本地使用，不写入后端 `runtime` 请求体；LLM `baseUrl` 会随 `runtime.vision` 或 `runtime.text` 传给后端，由后端选择 AI Provider。

前端设置面板和后端请求体使用统一 `runtime` 对象：

```json
{
  "runtime": {
    "dataSource": "mock",
    "vision": {
      "mode": "mock",
      "apiFormat": "volcengine-ark",
      "baseUrl": "http://localhost:11434/v1",
      "model": "llava",
      "apiKey": ""
    },
    "text": {
      "mode": "llm",
      "apiFormat": "volcengine-ark",
      "baseUrl": "http://localhost:11434/v1",
      "model": "qwen2.5",
      "apiKey": ""
    }
  }
}
```

字段说明：

- `dataSource`：商品数据源，支持 `mock` 和 `postgres`；后者要求后端已配置 PostgreSQL 商品数据源。
- `vision`：视觉识别配置，用于 `/product/recognize`。
- `text`：文本推理配置，用于 `/filter/parse` 和 `/suggestion/generate`。
- `mode=mock`：不调用真实 LLM，使用 Mock 或规则响应。
- `mode=llm`：调用 OpenAI-compatible `/chat/completions` 接口。
- `apiFormat`：API 格式适配。当前支持 `openai-compatible`、`volcengine-ark`、`ollama`。

## API 格式

| apiFormat | Base URL 示例 | 实际请求 |
|-----------|---------------|----------|
| `openai-compatible` | `https://api.openai.com/v1` | `{baseUrl}/chat/completions` |
| `volcengine-ark` | `https://ark.cn-beijing.volces.com/api/v3` | `{baseUrl}/chat/completions` |
| `ollama` | `http://localhost:11434` | `{baseUrl}/api/chat` |

`openai-compatible` 和 `volcengine-ark` 使用 Bearer Token 鉴权。`ollama` 原生格式默认不需要 API key，但如果代理服务要求鉴权，也会透传 Bearer Token。

兼容策略：早期本地客户端可能保存过 `doubao`、`ark`、`volcengine`、`豆包`、`方舟` 等旧文本值。前端启动时会把这些值归一化为 `volcengine-ark`，后端请求 Schema 也会做同样归一化，避免旧本地配置触发 `Invalid request parameters`。

## 客户端本地持久化

Flutter 客户端使用 `shared_preferences` 保存运行时配置，避免每次启动重新填写。

隐私约束：

- 主界面只展示数据源和 AI 模式摘要，不直接显示 Base URL、模型名或 API key。
- 需要修改配置时，通过 Settings 区域的 `Configure runtime` 打开弹窗填写。
- 点击 `Apply` 后配置保存到本地并关闭弹窗；点击 `Cancel` 不保存。
- 启动时只读取本地配置，不会自动写回默认值，避免覆盖上次保存的配置。

当前会保存：

- 主后端地址：`apiBaseUrl`
- 商品数据源：`dataSource`
- 视觉处理：`mode`、`baseUrl`、`model`、`apiKey`
- 文本能力：`mode`、`baseUrl`、`model`、`apiKey`

这些值只保存在客户端本地存储中，不写入后端 `.env`、代码或仓库文件。更换设备、清理浏览器站点数据、卸载 App 后需要重新填写。

当前 `shared_preferences` 适用于本地 Demo 的持久化需求，但不等同于加密安全存储。若进入生产环境，应改用平台安全存储、服务端密钥托管或受控代理，避免长期在普通客户端存储中保存 API key。

## 结构化输出

LLM 模式内置结构化输出 Prompt，并通过 Zod Schema 校验：

- 视觉识别输出 `ProductAttributes`：`category`、`brand`、`model`、`color`、`size`、`price_range`、`keywords`、`confidence`。
- 自然语言筛选输出 `FilterConditions`：`price`、`color`、`brand`、`rating`、`sales`、`store_type`。
- 智能建议输出 `SuggestionCard[]`：`type`、`title`、`description`、`action`、`params`、`priority`。

Prompt 当前集中在 `backend/src/ai/prompts.ts`，调用实现位于 `backend/src/ai/providers/llm.provider.ts`。

视觉 Prompt 会给出 JSON 样例，但不要求模型估算价格。视觉阶段只负责商品标签和可见属性；`price_range` 由后端兼容补为 `null`，真实价格与比价必须来自商品数据源。

## 回退策略

- 视觉识别：LLM 请求失败、JSON 解析失败或 Schema 校验失败时，回退 `MockAIProvider`。
- 自然语言筛选：LLM 解析失败时，回退规则解析 `parseFilterQuery`。
- 智能建议：LLM 生成失败或返回空列表时，回退数据驱动策略 `generateSuggestions`。

识别结果会返回 `ai` 执行信息，前端在识别属性区展示：

- `requestedMode`：用户选择的模式。
- `activeProvider`：实际执行识别的 provider。
- `usedFallback`：是否发生回退。
- `fallbackReason`：回退原因，例如模型不支持图片、地址错误、缺少模型名或接口返回非 JSON。

## 数据驱动建议

智能建议不得硬编码价格或数量。前端调用 `/suggestion/generate` 时优先传入当前页面 `products`；后端若收到 `products`，直接基于该集合统计最低价、均价、平台数、官方店数量、销量和评分，再生成建议卡片。

## 本地验证建议

由用户本机运行：

```bash
cd backend
npm run typecheck
npm test

cd ../flutter_app
dart format lib/main.dart
flutter analyze
```

Codex 沙箱中已确认 `npm run typecheck` 可通过；`npm test` 在当前 Windows 沙箱曾因 Vitest worker `spawn EPERM` 未能执行。
