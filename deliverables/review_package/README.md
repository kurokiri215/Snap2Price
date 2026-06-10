# 评审交付包说明

本目录收敛评委快速验收需要直接打开的材料，不替代 `docs/` 中的完整工程文档。

## 推荐阅读顺序

1. `standard_operation_paths.md`
   - 先按“快速 Mock 演示路径”启动项目。
   - 如需展示生产级数据管理和分布式高并发能力，再按“PostgreSQL + Redis 演示路径”切换。

2. `minimum_validation_cases.md`
   - 使用 1 张本地 iPhone 16 图片验证核心功能。
   - 用例包含图片放置路径、标准操作路径和预期结果。

3. 根目录 `README.md`
   - 查看完整启动命令、环境配置、PostgreSQL/Redis 验收和并发验证说明。

4. 评审专项材料
   - `project_roles.md`：项目分工说明。
   - `architecture_design.md`：系统架构、数据流与模块边界。
   - `api_specification.md` 和 `openapi.yaml`：API 说明与 OpenAPI 规范。
   - `mock_data_documentation.md`：商品模拟数据说明。
   - `ai_usage_summary.md`：AI 工具使用与 AI 编码调优总结。

## 当前交付口径

- 主演示端：Flutter Web。
- 默认演示模式：Mock AI + Mock 数据源，无需 Redis/PostgreSQL。
- 生产级演示模式：PostgreSQL 商品数据源 + Redis 分布式请求保护。
- Android 端：保留跨端适配能力，可作为补充验证；当前不强制封装 APK。

## 验收核心链路

```text
图片输入
  -> 后端 AI/Mock 识别商品属性
  -> 商品数据源召回商品
  -> 商品列表与比价统计
  -> 智能建议卡片
  -> 自然语言筛选
  -> 属性修正
  -> 商品详情与模拟购买链接
```

## 注意事项

- 当前商品数据用于本地演示，不代表真实电商库存或实时价格。
- `product_url` 是稳定生成的模拟购物链接，用于展示识物后进入购物入口的业务闭环。
- 当前规则召回用于演示闭环和异常结果护栏，不应包装为生产级优秀召回；生产级召回可继续演进为搜索服务、向量召回、商品知识库和用户行为反馈。
