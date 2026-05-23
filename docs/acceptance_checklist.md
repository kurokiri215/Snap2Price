# 验收清单

> 每个任务完成前用本清单检查。未满足项要么修复，要么在任务看板和回复中说明原因。

---

## 全局验收

- [ ] 代码能在当前仓库目录内运行，不依赖未记录的本机路径。
- [ ] 未提交真实密钥、Token、Cookie、账号密码。
- [ ] 未实现端侧 AI 推理。
- [ ] 未编写电商爬虫或绕过平台规则的数据采集代码。
- [ ] Mock 模式可用，便于无密钥演示。
- [ ] 相关文档已同步更新。

---

## 后端验收

- [ ] Express 服务可启动。
- [ ] 健康检查接口可访问。
- [ ] API 返回统一响应格式。
- [ ] 请求参数有校验。
- [ ] 错误有稳定错误码和用户友好信息。
- [ ] AI、数据源、业务服务分层清晰。
- [ ] 关键服务有单元测试或 smoke test。
- [ ] 日志不输出密钥或完整图片 base64。

---

## API 验收

- [ ] `POST /api/v1/product/recognize` 可返回 `sessionId`、`attributes`、`products`、`stats`。
- [ ] `POST /api/v1/filter/parse` 可解析常见中文筛选条件并返回筛选后商品。
- [ ] `POST /api/v1/suggestion/generate` 可返回 3-5 个建议卡片。
- [ ] `POST /api/v1/product/search` 可按关键词和属性检索商品。
- [ ] `POST /api/v1/product/correct` 可根据用户修正重新检索商品。
- [ ] API 变更已同步 `api_design.md`。

---

## AI 验收

- [ ] VLM 商品识别输出符合 `ProductAttributes` Schema。
- [ ] LLM 筛选解析输出符合 `FilterConditions` Schema。
- [ ] LLM 建议生成输出符合 `SuggestionCard[]` Schema。
- [ ] JSON 校验失败有修复、重试或降级策略。
- [ ] 火山引擎 Provider 和 Mock Provider 可切换。
- [ ] Prompt 变更已同步 `prompt_design.md`。

---

## 数据验收

- [ ] Mock 商品数据 JSON 格式合法。
- [ ] 商品数据至少覆盖淘宝、京东、拼多多三个平台。
- [ ] 商品数据至少覆盖手机、电脑、服装/鞋服等主要类目。
- [ ] 商品字段与 `data_design.md` 保持一致。
- [ ] 数据生成脚本可重复运行。

---

## Flutter 验收

- [ ] Web 可上传图片。
- [ ] Android 可拍照或选择图片。
- [ ] 识别过程有 loading 状态。
- [ ] 识别失败有错误提示和重试入口。
- [ ] 识别结果展示类目、品牌、型号、颜色、置信度。
- [ ] 商品列表展示图片、标题、价格、平台、店铺、销量、评分。
- [ ] 建议卡片可点击并触发对应动作。
- [ ] 自然语言筛选条件可见、可清除。
- [ ] 空状态、错误态、加载态完整。

---

## 演示验收

- [ ] 可以从首页完成一次完整演示：图片输入 -> 识别 -> 商品列表 -> 建议 -> 筛选。
- [ ] Flutter Web 可部署访问。
- [ ] Android APK 可安装运行。
- [ ] 部署和演示步骤已写入 `deployment.md` 或 README。

