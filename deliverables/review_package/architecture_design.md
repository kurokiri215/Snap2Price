# 架构设计文档

本项目是“AI 拍照识物与智能比价购物助手”，核心链路是：

```text
图片输入 -> 后端 AI识别 -> 商品召回 -> 商品列表 -> 智能建议 -> 自然语言筛选 -> 比价决策 -> 商品链接
```

## 1. 系统架构图

```mermaid
flowchart LR
  User["用户 / 评委"] --> Flutter["Flutter Web / Android"]
  Flutter --> API["Express REST API"]

  API --> Guard["请求保护\n限流 / 并发闸门"]
  Guard --> Memory["Memory Guard\n快速演示"]
  Guard --> Redis["Redis Guard\n分布式演示"]

  API --> Runtime["Runtime Config\nMock / LLM\nMock / PostgreSQL"]
  Runtime --> AI["AI Provider\nMock / LLM / Ark / Ollama"]

  API --> Recognition["RecognitionService\n识别编排"]
  API --> Filter["FilterService\n自然语言筛选"]
  API --> Suggestion["SuggestionService\n建议卡片"]
  API --> Search["SearchService\n召回/过滤/排序"]

  Recognition --> Search
  Filter --> Search
  Suggestion --> Stats["ProductStatsService\n比价统计"]
  Search --> Stats

  Search --> DataSource["DataSource Interface"]
  DataSource --> Mock["MockDataSource\nJSON + 内存索引"]
  DataSource --> PG["PostgresDataSource\n全文检索 + 模糊搜索"]

  Mock --> Products["商品数据"]
  PG --> Products
  Products --> Flutter
```

## 2. 数据流

```mermaid
sequenceDiagram
  participant U as 用户
  participant F as Flutter
  participant B as Node.js Backend
  participant A as AI Provider
  participant S as SearchService
  participant D as DataSource

  U->>F: 选择/拍摄图片
  F->>B: POST /product/recognize
  B->>A: 识别商品属性
  A-->>B: category/brand/model/color/keywords
  B->>S: 按识别属性检索
  S->>D: 获取候选商品
  D-->>S: 商品候选
  S-->>B: 过滤、评分、排序后的商品
  B-->>F: attributes/products/stats/suggestions/search
  U->>F: 点击建议卡片或输入自然语言筛选
  F->>B: POST /filter/parse 或本地应用卡片规则
  B-->>F: 筛选后的商品与统计
```

## 3. 模块边界

| 模块 | 负责内容 | 不负责内容 |
| --- | --- | --- |
| Flutter 客户端 | 图片输入、状态管理、商品展示、建议卡片交互、自然语言筛选入口、商品详情和链接复制 | 不做端侧 AI 推理，不直接连接数据库和 Redis |
| Express API | 请求校验、统一响应、运行时配置读取、业务服务编排 | 不直接写死检索规则，不暴露密钥 |
| AI Provider | 封装 Mock、OpenAI-compatible、Ark/Ollama 等模型调用 | 不决定商品排序和比价结论 |
| RecognitionService | 识别流程编排，把 AI 输出转为可检索属性 | 不直接访问具体数据库 |
| SearchService | 多字段召回、结构化过滤、评分排序、放宽策略、匹配解释 | 不保存商品数据 |
| SuggestionService | 基于当前商品集合生成可执行建议卡片 | 不凭空编造价格和库存 |
| DataSource | 隔离 Mock JSON、PostgreSQL 或未来搜索服务 | 不理解业务交互状态 |
| PostgreSQL | 商品数据持久化、索引、全文检索、模糊搜索 | 不暴露给 App |
| Redis | 分布式限流和并发计数 | 不保存业务商品详情 |

## 4. 核心设计取舍

- AI 输出不直接驱动 UI 结论，必须经过 Schema 校验、检索和数据统计。
- 建议卡片基于当前商品结果集生成，点击后只做筛选或排序，避免卡片数量和结果数量不一致。
- 默认 Mock + memory 保证评委快速试用；PostgreSQL + Redis 用于展示生产级数据管理和分布式请求保护。
- 商品链接使用 `product_url` 模拟字段，展示识物后进入购物入口的业务闭环，不依赖真实电商 API。

## 5. 扩展路径

| 扩展方向 | 当前基础 | 后续方案 |
| --- | --- | --- |
| 真实数据源 | `DataSource` interface | 接入合法平台 API 或独立搜索服务 |
| 更强召回 | `SearchService` + PostgreSQL 全文/模糊搜索 | 向量召回、商品知识库、行为反馈、混合检索 |
| 模型替换 | `AIProvider` interface | 接入火山引擎、OpenAI-compatible、本地 LLM |
| 高并发 | Redis 请求保护 | API 网关限流、队列、熔断、缓存、多实例部署 |
| 上线 App | Flutter 客户端 | 固定 HTTPS API 域名，后端部署到云服务器或容器平台 |
