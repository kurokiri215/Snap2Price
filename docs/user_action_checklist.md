# 用户待办清单

> 最新决策：不再准备线上 Demo。以下事项只面向本地演示、演示视频和最终提交材料。Codex 不会直接运行 Flutter/Dart/Gradle/Chrome 等可能卡住的命令。

---

## 不再需要你处理的事项

- 不需要注册或配置 Render、Railway、Vercel、Cloudflare Pages 等部署平台。
- 不需要准备公网后端 URL、域名、HTTPS 证书或线上 CORS 配置。
- 不需要为 Flutter Web 构建传入线上 `API_BASE_URL`。
- 不需要提供 Docker 镜像、容器仓库或云服务器信息。

---

## 一、Flutter 本机验证

由用户本机执行并回传结果：

```powershell
cd D:\AI_byte_class\flutter_app
flutter analyze
flutter build web --release
```

如需提供 Android APK：

```powershell
flutter build apk --release
```

验证结果需要记录：

- `flutter analyze` 是否无问题。
- `flutter build web --release` 是否生成 `flutter_app\build\web`。
- 如构建 APK，是否生成 `flutter_app\build\app\outputs\flutter-apk\app-release.apk`。

---

## 二、本地端到端演示

1. 启动后端：

   ```powershell
   cd D:\AI_byte_class\backend
   npm run dev
   ```

2. 启动 Flutter Web：

   ```powershell
   cd D:\AI_byte_class\flutter_app
   flutter run -d chrome
   ```

3. 按 `docs/demo_cases.md` 完成至少一轮演示：

   - 图片识别
   - 商品召回
   - 建议卡片点击
   - 自然语言筛选
   - 跨平台比价
   - 属性修正或检索放宽提示

---

## 三、真实 LLM 验证（可选）

如果评审前要展示真实 LLM 效果，在客户端设置弹窗中分别配置：

- Vision：模式选择 `LLM`，API format 选择 `Volcengine Ark`，Base URL 填 `https://ark.cn-beijing.volces.com/api/v3`，模型名填 Ark EP。
- Text：按同样方式配置文本模型，或先保持 Mock。
- API key 只在客户端本地填写，不要发到聊天和仓库。

验证点：

- 识别结果中 `ai.requestedMode` 为 `llm`。
- `ai.activeProvider` 为 `llm` 或明确显示 fallback 原因。
- 商品列表可以通过 `search` 字段看到完整匹配或检索放宽状态。

---

## 四、演示视频

录制 3-5 分钟视频，建议结构：

1. 20 秒：说明项目目标，解决“看到想买但难以检索”的问题。
2. 60 秒：上传样例图片，展示识别属性、商品列表和比价统计。
3. 60 秒：点击建议卡片，展示低价/官方店/高评分等可执行建议。
4. 60 秒：输入自然语言筛选，展示结构化筛选和列表刷新。
5. 40 秒：展示属性修正或检索放宽提示，说明容错能力。
6. 20 秒：总结架构、AI 编排和隐私合规。

---

## 五、最终提交前确认

- [ ] 本地 Demo 可按 `docs/demo_runbook.md` 启动。
- [ ] 最小功能验证用例集可按 `docs/demo_cases.md` 复现。
- [ ] 3-5 分钟演示视频已录制。
- [ ] 根目录 `README.md` 启动说明无误。
- [ ] `docs/project_roles.md` 按个人项目说明确认无误。
- [ ] 不提交 `.env`、API key、本地客户端配置、原始数据集和中间产物。
