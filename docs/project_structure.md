# 项目结构

> AI 拍照识物与智能比价购物助手 - 项目目录结构

---

## 当前实际结构（2026-05-23）

以下目录和文件已创建：

```text
D:\AI_byte_class\
├── .env.example
├── .gitignore
├── AGENTS.md
├── CLAUDE.md
├── data/
│   └── mock_products.json
├── docs/
├── scripts/
│   └── generate_mock_data.mjs
└── backend/
    ├── .env.example
    ├── README.md
    ├── package.json
    ├── package-lock.json
    ├── tsconfig.json
    ├── src/
    │   ├── index.ts
    │   ├── server.ts
    │   ├── config/
    │   │   ├── env.ts
    │   │   └── logger.ts
    │   ├── errors/
    │   │   └── appError.ts
    │   ├── middleware/
    │   │   ├── errorHandler.ts
    │   │   └── notFound.ts
    │   ├── routes/
    │   │   ├── health.routes.ts
    │   │   └── index.ts
    │   ├── types/
    │   │   └── api.ts
    │   └── utils/
    │       └── apiResponse.ts
    └── tests/
        └── health.test.ts
```

`flutter_app/` 已创建，当前已替换默认计数器页，作为 Flutter Mock API 首屏继续开发。

---

## 一、整体项目结构（Monorepo）

```
D:\AI_byte_class\
│
├── docs/                           # 文档目录
│   ├── tech_stack.md               # 技术栈
│   ├── architecture.md             # 系统架构
│   ├── project_structure.md        # 项目结构（本文档）
│   ├── ai_pipeline.md              # AI流程设计
│   ├── prompt_design.md            # Prompt模板设计
│   ├── data_design.md              # 数据设计
│   ├── api_design.md               # API设计
│   ├── functional_requirements.md  # 功能需求
│   ├── development_plan.md         # 开发计划
│   ├── deployment.md               # 部署方案
│   ├── flutter_setup.md            # Flutter环境配置
│   └── README.md                   # 文档索引
│
├── flutter_app/                    # Flutter客户端项目
│   ├── lib/
│   ├── test/
│   ├── web/
│   ├── android/
│   ├── ios/
│   └── pubspec.yaml
│
├── backend/                        # Node.js后端项目
│   ├── src/
│   ├── prisma/
│   ├── tests/
│   ├── package.json
│   └── tsconfig.json
│
├── data/                           # 模拟数据
│   ├── mock_products.json
│   └── generator.ts
│
├── prompts/                        # Prompt模板
│   ├── recognition.md
│   ├── filter.md
│   └── suggestion.md
│
├── scripts/                        # 工具脚本
│   ├── generate_data.ts
│   └── seed_db.ts
│
├── docker-compose.yml              # Docker配置
├── .env.example                    # 环境变量示例
├── CLAUDE.md                       # Claude Code指引
└── README.md                       # 项目说明
```

---

## 二、Flutter 客户端结构

```
flutter_app/
│
├── lib/                            # 源代码
│   ├── main.dart                   # 应用入口
│   ├── app.dart                    # App配置
│   │
│   ├── core/                       # 核心模块
│   │   ├── api/                    # API层
│   │   │   ├── api_client.dart     # HTTP客户端
│   │   │   ├── endpoints.dart      # API端点定义
│   │   │   └── interceptors.dart   # 拦截器
│   │   │
│   │   ├── models/                 # 数据模型
│   │   │   ├── product.dart
│   │   │   ├── product_attributes.dart
│   │   │   ├── suggestion_card.dart
│   │   │   ├── filter_condition.dart
│   │   │   ├── session.dart
│   │   │
│   │   ├── state/                  # 状态管理
│   │   │   ├── providers/
│   │   │   │   ├── product_provider.dart
│   │   │   │   ├── session_provider.dart
│   │   │   │   ├── filter_provider.dart
│   │   │
│   │   ├── services/               # 业务服务
│   │   │   ├── recognition_service.dart
│   │   │   ├── search_service.dart
│   │   │   ├── filter_service.dart
│   │   │
│   │   ├── utils/                  # 工具函数
│   │   │   ├── image_utils.dart
│   │   │   ├── validators.dart
│   │   │   ├── formatters.dart
│   │
│   ├── features/                   # 功能模块
│   │   ├── camera/                 # 拍照识物
│   │   │   ├── camera_page.dart
│   │   │   ├── camera_controller.dart
│   │   │   ├── widgets/
│   │   │   │   ├── camera_preview.dart
│   │   │   │   ├── capture_button.dart
│   │   │
│   │   ├── recognition/            # 识别结果
│   │   │   ├── recognition_page.dart
│   │   │   ├── widgets/
│   │   │   │   ├── attributes_display.dart
│   │   │   │   ├── attribute_tag.dart
│   │   │   │   ├── correction_dialog.dart
│   │   │   │   ├── confidence_indicator.dart
│   │   │
│   │   ├── suggestions/            # 智能建议
│   │   │   ├── widgets/
│   │   │   │   ├── suggestion_cards.dart
│   │   │   │   ├── suggestion_card.dart
│   │   │
│   │   ├── products/               # 商品列表
│   │   │   ├── product_list_page.dart
│   │   │   ├── widgets/
│   │   │   │   ├── product_card.dart
│   │   │   │   ├── product_grid.dart
│   │   │   │   ├── sort_selector.dart
│   │   │   │   ├── platform_indicator.dart
│   │   │
│   │   ├── filter/                 # 自然语言筛选
│   │   │   ├── widgets/
│   │   │   │   ├── chat_input.dart
│   │   │   │   ├── filter_chips.dart
│   │   │
│   │   ├── price_compare/          # 跨平台比价
│   │   │   ├── price_compare_page.dart
│   │   │   ├── widgets/
│   │   │   │   ├── platform_price_card.dart
│   │   │   │   ├── price_stats_widget.dart
│   │   │
│   │   ├── common/                 # 共享页面
│   │   │   ├── home_page.dart
│   │   │   ├── loading_page.dart
│   │   │   ├── error_page.dart
│   │
│   ├── shared/                     # 共享组件
│   │   ├── widgets/
│   │   │   ├── loading_overlay.dart
│   │   │   ├── error_display.dart
│   │   │   ├── empty_state.dart
│   │   │   ├── app_button.dart
│   │   │
│   │   ├── theme/
│   │   │   ├── app_theme.dart
│   │   │   ├── colors.dart
│   │   │   ├── text_styles.dart
│   │   │   ├── dimensions.dart
│   │
│   ├── config/                     # 配置
│   │   ├── app_config.dart
│   │   ├── env_config.dart
│   │   ├── routes.dart
│   │
│   └── constants/                  # 常量
│       ├── categories.dart
│       ├── platforms.dart
│       ├── sort_options.dart
│
├── test/                           # 测试
│   ├── unit/
│   ├── widget/
│   └── integration/
│
├── assets/                         # 资源文件
│   ├── images/
│   ├── icons/
│   └── fonts/
│
├── web/                            # Flutter Web配置
│   ├── index.html
│   ├── manifest.json
│   ├── favicon.png
│
├── android/                        # Android配置
│   ├── app/
│   └── build.gradle
│
├── ios/                            # iOS配置
│   ├── Runner/
│   └── Podfile
│
├── pubspec.yaml                    # 依赖配置
├── analysis_options.yaml           # Dart分析配置
└── build.yaml                      # 构建配置
```

---

## 三、Node.js 后端结构

```
backend/
│
├── src/                            # 源代码
│   ├── index.ts                    # 入口文件
│   ├── server.ts                   # Express配置
│   │
│   ├── config/                     # 配置
│   │   ├── database.ts             # 数据库配置
│   │   ├── redis.ts                # Redis配置
│   │   ├── volcengine.ts           # 火山引擎配置
│   │   ├── env.ts                  # 环境变量
│   │   ├── logger.ts               # 日志配置
│   │
│   ├── routes/                     # API路由
│   │   ├── index.ts                # 路由注册
│   │   ├── product.routes.ts       # 商品路由
│   │   ├── search.routes.ts        # 搜索路由
│   │   ├── filter.routes.ts        # 筛选路由
│   │   ├── suggestion.routes.ts    # 建议路由
│   │   ├── session.routes.ts       # 会话路由
│   │
│   ├── controllers/                # 控制器
│   │   ├── product.controller.ts
│   │   ├── search.controller.ts
│   │   ├── filter.controller.ts
│   │   ├── suggestion.controller.ts
│   │   ├── session.controller.ts
│   │
│   ├── services/                   # 业务服务
│   │   ├── recognition.service.ts  # 识别服务
│   │   ├── search.service.ts       # 搜索服务
│   │   ├── filter.service.ts       # 筛选服务
│   │   ├── suggestion.service.ts   # 建议服务
│   │   ├── sort.service.ts         # 排序服务
│   │   ├── platform.service.ts     # 平台聚合服务
│   │   ├── session.service.ts      # 会话服务
│   │
│   ├── ai/                         # AI模块
│   │   ├── index.ts                # AI模块入口
│   │   ├── orchestrator.ts         # AI编排器
│   │   ├── clients/
│   │   │   ├── vlm.client.ts       # VLM客户端
│   │   │   ├── llm.client.ts       # LLM客户端
│   │   │   ├── embedding.client.ts # Embedding客户端（可选）
│   │   │
│   │   ├── prompts/
│   │   │   ├── manager.ts          # Prompt管理器
│   │   │   ├── loader.ts           # Prompt加载器
│   │   │   ├── templates/          # Prompt模板文件
│   │   │   │   ├── recognition.ts
│   │   │   │   ├── filter.ts
│   │   │   │   ├── suggestion.ts
│   │   │   │   ├── correction.ts
│   │   │
│   │   ├── context/
│   │   │   ├── manager.ts          # 上下文管理器
│   │   │   ├── session.ts          # 会话上下文
│   │   │
│   │   ├── validation/
│   │   │   ├── schema.ts           # JSON Schema定义
│   │   │   ├── validator.ts        # 输出验证器
│   │   │   ├── repair.ts           # 输出修复器
│   │   │
│   │   ├── fallback/
│   │   │   ├── retry.ts            # 重试策略
│   │   │   ├── circuit_breaker.ts  # 熔断器
│   │   │
│   ├── data/                       # 数据模块
│   │   ├── sources/
│   │   │   ├── interface.ts        # DataSource接口
│   │   │   ├── factory.ts          # 适配器工厂
│   │   │   ├── mock.source.ts      # 模拟数据源
│   │   │   ├── taobao.source.ts    # 淘宝适配器（预留）
│   │   │   ├── jd.source.ts        # 京东适配器（预留）
│   │   │   ├── pdd.source.ts       # 拼多多适配器（预留）
│   │   │
│   │   ├── repository/
│   │   │   ├── product.repo.ts     # 商品仓储
│   │   │   ├── session.repo.ts     # 会话仓储
│   │   │
│   │   ├── cache/
│   │   │   ├── redis.ts            # Redis缓存
│   │   │   ├── memory.ts           # 内存缓存
│   │   │
│   ├── middleware/                 # 中间件
│   │   ├── auth.ts                 # 认证（预留）
│   │   ├── cors.ts                 # CORS处理
│   │   ├── rate_limit.ts           # 限流
│   │   ├── error_handler.ts        # 错误处理
│   │   ├── request_logger.ts       # 请求日志
│   │   ├── validator.ts            # 请求验证
│   │
│   ├── utils/                      # 工具函数
│   │   ├── logger.ts               # 日志工具
│   │   ├── crypto.ts               # 加密工具
│   │   ├── image.ts                # 图片处理
│   │   ├── similarity.ts           # 相似度计算
│   │   ├── dedup.ts                # 去重工具
│   │
│   ├── types/                      # 类型定义
│   │   ├── product.ts
│   │   ├── session.ts
│   │   ├── request.ts
│   │   ├── response.ts
│   │   ├── ai.ts
│   │   ├── error.ts
│   │
│   ├── constants/                  # 常量
│   │   ├── categories.ts
│   │   ├── platforms.ts
│   │   ├── sort_options.ts
│   │   ├── error_codes.ts
│   │
│   └── errors/                     # 错误定义
│       ├── app_error.ts
│       ├── api_error.ts
│       ├── ai_error.ts
│
├── prisma/                         # Prisma配置
│   ├── schema.prisma               # 数据库Schema
│   ├── migrations/                 # 迁移文件
│   └── seed.ts                     # 数据填充脚本
│
├── tests/                          # 测试
│   ├── unit/
│   ├── integration/
│   └── e2e/
│
├── data/                           # 模拟数据（可移至根目录）
│   ├── mock_products.json
│   │
├── package.json                    # 依赖配置
├── tsconfig.json                   # TypeScript配置
├── nodemon.json                    # Nodemon配置
├── .env.example                    # 环境变量示例
├── Dockerfile                      # Docker配置
└── README.md                       # 项目说明
```

---

## 四、Prompt模板目录结构

```
prompts/
│
├── templates/                      # 模板文件
│   ├── recognition_v1.md           # 商品识别模板
│   ├── filter_v1.md                # 筛选解析模板
│   ├── suggestion_v1.md            # 建议生成模板
│   ├── correction_v1.md            # 属性修正模板
│   └── intent_v1.md                # 意图识别模板
│
├── schemas/                        # JSON Schema
│   ├── product_attributes.json
│   ├── filter_conditions.json
│   ├── suggestion_cards.json
│   ├── intent.json
│
├── examples/                       # Few-Shot示例
│   ├── recognition_examples.json
│   ├── filter_examples.json
│   ├── suggestion_examples.json
│
└── README.md                       # Prompt设计说明
```

---

## 五、数据目录结构

```
data/
│
├── mock_products.json              # 模拟商品数据
│
├── categories/                     # 类目数据
│   ├── phones.json                 # 手机类目
│   ├── computers.json              # 电脑类目
│   ├── clothing.json               # 服装类目
│   ├── electronics.json            # 电子类目
│   ├── beauty.json                 # 美妆类目
│   ├── others.json                 # 其他类目
│
├── images/                         # 商品图片（可选）
│   ├── placeholder/
│
└── generator.ts                    # 数据生成脚本
```

---

## 六、文件命名规范

### Flutter/Dart
- 文件名：snake_case（如 `product_card.dart`）
- 类名：PascalCase（如 `ProductCard`）
- 变量/函数：camelCase（如 `loadProducts`）

### TypeScript/Node.js
- 文件名：kebab-case 或 camelCase（如 `product.controller.ts`）
- 类名：PascalCase（如 `ProductController`）
- 变量/函数：camelCase（如 `loadProducts`）
- 接口：PascalCase + I前缀可选（如 `DataSource`）

### 文档
- 文件名：snake_case（如 `tech_stack.md`）
- 使用中文标题
