# 验收清单

> 每个任务完成前使用本清单检查。未满足项要么修复，要么在任务看板和回复中说明原因。

---

## 全局验收

- [x] 代码能在当前仓库目录内运行，不依赖未记录的本机路径。
- [x] 未提交真实密钥、Token、Cookie、账号密码。
- [x] 未实现端侧 AI 推理。
- [x] 未编写电商爬虫或绕过平台规则的数据采集代码。
- [x] Mock 模式可用，便于无密钥演示。
- [x] 相关文档已同步更新。

---

## 后端验收

- [x] Express 服务可启动。
- [x] 健康检查接口可访问。
- [x] API 返回统一响应格式。
- [x] 请求参数有 Zod 校验。
- [x] 错误有稳定错误响应。
- [x] AI、数据源、业务服务分层清晰。
- [x] 关键服务有测试或 smoke test。
- [x] 日志不输出密钥或完整图片 base64。

---

## API 验收

- [x] `POST /api/v1/product/recognize` 可返回 `sessionId`、`attributes`、`products`、`stats`。
- [x] `POST /api/v1/filter/parse` 可解析常见中文筛选条件并返回筛选后商品。
- [x] `POST /api/v1/suggestion/generate` 可返回 3-5 个建议卡片。
- [x] `POST /api/v1/product/search` 可按关键词和属性检索商品。
- [x] `POST /api/v1/product/sort` 可按价格、销量、评分、综合排序。
- [x] `POST /api/v1/product/correct` 可根据用户修正重新检索商品。
- [x] API 变更已同步 `api_design.md`。

---

## AI 验收

- [x] Mock VLM 商品识别输出符合 `ProductAttributes` Schema。
- [x] Mock 筛选解析输出符合 `FilterConditions` Schema。
- [x] 建议生成输出符合 `SuggestionCard[]` Schema。
- [x] JSON 校验失败有统一错误响应。
- [x] AI Provider 抽象支持 Mock 与 Volcengine 占位切换。
- [ ] 火山引擎真实 Provider 已完成签名请求和模型调用。
- [ ] Prompt 真实调用样例已验证。

---

## 数据验收

- [x] Mock 商品数据 JSON 格式合法。
- [x] 商品数据覆盖淘宝、京东、拼多多三个平台。
- [x] 商品数据覆盖手机、电脑、鞋服等主要类目。
- [x] 商品字段与 `data_design.md` 保持一致。
- [x] 数据生成脚本可重复运行。

---

## Flutter 验收

- [x] Web 可选择图片。
- [x] Android 可拍照或选择图片。
- [x] 识别过程有 loading 状态。
- [x] 识别失败有错误提示。
- [x] 识别结果展示类目、品牌、型号、置信度。
- [x] 商品列表展示标题、价格、平台、店铺、销量、评分。
- [x] 建议卡片可点击并触发对应动作。
- [x] 自然语言筛选条件可见。
- [x] 跨平台比价统计可见。
- [x] 识别属性可修正并刷新列表。
- [x] 空状态、错误态、加载态完整。

---

## 演示验收

- [x] 可以从首页完成一次完整 Mock 演示：图片输入 -> 识别 -> 商品列表 -> 建议 -> 筛选 -> 比价 -> 属性修正。
- [x] Flutter Web 已完成 release 构建。
- [x] Android APK 已完成 release 构建。
- [x] 演示步骤已写入 `demo_runbook.md`。
- [ ] 线上部署地址已确认。
