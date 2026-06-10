# 评审架构讲解稿

> 用于 10 分钟项目设计讲解。重点突出模块边界、AI 编排、数据流和可扩展性。

---

## 一、系统总览

```mermaid
flowchart LR
  User["用户 / 评委"] --> Web["Flutter Web / Android"]
  Web --> API["Node.js Express API"]
  API --> Runtime["Runtime Config<br/>Mock / LLM<br/>Vision / Text 分离"]
  API --> AI["AI Provider<br/>Mock / OpenAI-compatible / Ark / Ollama"]
  API --> Search["SearchService<br/>召回 / 评分 / 放宽"]
  API --> Suggest["SuggestionService<br/>数据驱动建议"]
  Search --> Data["MockDataSource<br/>data/mock_products.json"]
  AI --> Schema["Zod Schema 校验<br/>失败回退"]
  Schema --> Search
  Data --> Stats["平台最低价 / 均价 / 商品数"]
  Suggest --> Web
  Stats --> Web
```

核心解释：

- Flutter 只做采集、展示和交互，不在端侧做 AI 推理。
- Node.js 后端负责编排 AI、检索、筛选、建议和比价统计。
- AI Provider 可插拔，当前支持 Mock 与 LLM 双模式。
- SearchService 把 LLM/VLM 的自然语言线索转成可解释的数据召回和排序。
- 建议卡片基于当前商品集合统计生成，不硬编码价格结论。

---

## 二、主链路数据流

```mermaid
sequenceDiagram
  participant U as 用户
  participant F as Flutter
  participant B as Backend API
  participant A as AI Provider
  participant S as SearchService
  participant D as MockDataSource

  U->>F: 上传/拍摄商品图片
  F->>B: POST /product/recognize<br/>image + runtime
  B->>A: 视觉识别 Prompt
  A-->>B: ProductAttributes JSON
  B->>B: Zod 校验 / normalize / fallback
  B->>S: attributes + keywords
  S->>D: 读取商品候选
  D-->>S: 商品集合
  S-->>B: products + search meta
  B->>B: 统计最低价、均价、平台分布
  B-->>F: attributes + products + stats + ai + search
  F-->>U: 展示识别、比价、建议卡片
```

评审讲解重点：

- `ai` 字段解释是否真实调用 LLM、是否发生 Mock 回退。
- `search` 字段解释是否放宽检索，以及放宽了哪些属性。
- `stats` 字段说明比价数据来自当前商品集合计算。

---

## 三、自然语言筛选链路

```mermaid
flowchart TD
  Input["用户输入<br/>3000 元以内，评分 4.5 以上"] --> Parse["/filter/parse"]
  Parse --> LLM["Text LLM<br/>结构化筛选条件"]
  LLM --> Validate["Zod Schema 校验"]
  Validate -->|成功| Conditions["FilterConditions"]
  Validate -->|失败| Rule["规则解析回退"]
  Rule --> Conditions
  Conditions --> Search["SearchService 硬过滤 + 排序"]
  Search --> Result["商品列表 + 统计刷新"]
```

工程价值：

- LLM 只负责把自然语言转为结构化条件。
- 价格、评分、店铺类型等明确偏好作为硬过滤。
- 商品召回仍由 SearchService 统一处理，避免筛选逻辑分散。

---

## 四、扩展点

| 扩展方向 | 当前边界 | 后续接入方式 |
|----------|----------|--------------|
| 新电商数据源 | `DataSource` / `MockDataSource` | 新增合法 API adapter，不影响识别和建议接口 |
| 新模型服务 | `AIProvider` / runtime config | 增加 provider 或 API format，不改业务控制器 |
| 更强检索 | `SearchService` | 可替换为全文检索、向量召回或混合检索 |
| 持久化存储 | 当前读取 JSON | 后续把 `Product` Schema 落到 PostgreSQL/Prisma |
| 更丰富建议 | `SuggestionStrategy[]` | 新增策略对象或让 LLM 改写策略标题 |

---

## 五、合规边界

- 不使用端侧 AI SDK。
- 不编写电商爬虫。
- 原始数据集不提交仓库。
- API key 不写入代码、文档或仓库。
- 本地 Demo 默认可用 Mock AI 闭环；真实 LLM 由用户在客户端本地配置。
