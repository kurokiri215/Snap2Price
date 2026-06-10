# 项目分工说明

本项目按个人项目准备评审材料。若后续以团队形式提交，可在本文件中补充成员姓名、角色和模块边界。

## 分工总览

| 模块 | 负责人 | 工作内容 |
| --- | --- | --- |
| 产品与需求拆解 | 本人 | 根据课题 PDF 梳理拍照识物、智能建议、自然语言筛选、跨平台比价和本地交付要求 |
| 系统架构 | 本人 | 设计 Flutter 客户端、Node.js 后端、AI Provider、SearchService、DataSource、PostgreSQL、Redis 的模块边界 |
| 后端 API | 本人 | 实现健康检查、商品识别、商品搜索、商品排序、属性修正、自然语言筛选、建议生成等接口 |
| AI Pipeline | 本人 | 设计视觉识别、文本筛选、建议生成的结构化输出、Prompt 约束、Schema 校验和 Mock/LLM 回退 |
| 商品数据 | 本人 | 生成 Mock 商品数据，转换公开样例数据，补充手机、电脑、数码、家电、配件等演示商品 |
| 检索与推荐 | 本人 | 实现多字段召回、全文检索、模糊搜索、类目词表护栏、建议卡片策略和比价统计 |
| Flutter 客户端 | 本人 | 实现图片输入、识别状态、商品列表、建议卡片、自然语言筛选、比价统计、属性修正和商品详情 |
| 生产级演示能力 | 本人 | 接入 PostgreSQL 商品数据源、Redis 分布式请求保护、限流、并发保护和本地生产级启动文档 |
| 隐私与合规 | 本人 | 约束 API key 不入库、不提交密钥、不实现端侧 AI SDK、不编写电商爬虫 |
| 测试与验收 | 本人 | 维护验收清单、最小功能验证用例、操作路径、后端 typecheck/build/test 和手工演示流程 |
| 评审材料 | 本人 | 整理架构设计、API 说明、模拟数据说明、AI 使用总结和交付包 |

## 评审说明口径

- 项目由本人完成核心设计、编码、调试、验证和文档整理。
- AI Coding 工具用于辅助生成代码、定位问题、整理文档和补充测试，但关键实现经过人工审查、运行验证和文档记录。
- Mock 数据、公开样例数据、模拟购买链接和生产级演示能力均在交付材料中明确边界，避免把演示数据包装为真实库存或实时价格。

## 可核对文件

| 内容 | 文件 |
| --- | --- |
| 后端 API | `backend/src/controllers/`, `backend/src/routes/` |
| AI Provider | `backend/src/ai/providers/` |
| 检索服务 | `backend/src/services/search.service.ts` |
| 建议卡片 | `backend/src/services/suggestion.service.ts` |
| 数据源适配 | `backend/src/data/sources/` |
| Flutter 客户端 | `flutter_app/lib/main.dart` |
| 模拟数据 | `data/mock_products.json` |
| 数据导入脚本 | `scripts/`, `backend/scripts/` |
| PostgreSQL Schema | `backend/sql/001_product_schema.sql` |
