# 本地交付方案

> 最新决策：不再准备线上 Demo，最终以清晰的本地环境搭建与启动指南、可运行源码、演示视频和验证用例集完成评审交付。

---

## 一、交付目标

| 目标 | 说明 |
|------|------|
| 本地 Demo | 评委可按文档在本地启动后端和 Flutter Web |
| 演示视频 | 录制 3-5 分钟产品亮点视频 |
| 源码与文档 | 提供完整源码、README、架构、API、AI Pipeline 和评审材料 |
| Android APK | 可选提供已构建 APK，方便移动端体验 |

---

## 二、本地运行架构

```text
Flutter Web / Android
  -> http://localhost:3000/api/v1
  -> Node.js Express backend
  -> data/mock_products.json
  -> Mock AI 或用户本地填写的 LLM API 配置
```

当前默认 API 地址：

```text
http://localhost:3000/api/v1
```

Flutter Web 已支持 `API_BASE_URL` 编译参数，但本地演示默认不需要设置。

---

## 三、后端启动

```powershell
cd D:\AI_byte_class\backend
npm install
npm run dev
```

健康检查：

```powershell
Invoke-RestMethod http://localhost:3000/api/v1/health
```

生产模式本地验证：

```powershell
cd D:\AI_byte_class\backend
npm run build
npm start
```

`npm start` 启动入口为：

```text
backend/dist/src/index.js
```

---

## 四、Flutter Web 本地演示

由用户本机执行：

```powershell
cd D:\AI_byte_class\flutter_app
flutter pub get
flutter run -d chrome
```

如果需要构建本地 Web 产物：

```powershell
flutter build web --release
```

已验证 Web 产物路径：

```text
D:\AI_byte_class\flutter_app\build\web
```

---

## 五、Android APK

由用户本机执行：

```powershell
cd D:\AI_byte_class\flutter_app
flutter build apk --release
```

已验证 APK 产物路径：

```text
D:\AI_byte_class\flutter_app\build\app\outputs\flutter-apk\app-release.apk
```

---

## 六、演示材料

评审提交建议包含：

- 根目录 `README.md`
- 本地演示手册：`docs/demo_runbook.md`
- 最小功能验证用例集：`docs/demo_cases.md`
- 评审优化计划：`docs/review_optimization_plan.md`
- 架构讲解：`docs/review_architecture.md`
- API 示例：`docs/api_examples.md`
- OpenAPI 规范：`docs/openapi.yaml`
- 项目分工说明：`docs/project_roles.md`
- AI Coding 总结：`docs/ai_coding_summary.md`
- 3-5 分钟演示视频

---

## 七、本地交付检查清单

提交前：

- [ ] 后端 `npm run typecheck` 通过。
- [ ] 后端 `npm test` 通过。
- [ ] 后端 `npm run build` 通过。
- [ ] 用户本机 `flutter analyze` 通过。
- [ ] 用户本机 `flutter build web --release` 通过。
- [ ] 如提供 APK，用户本机 `flutter build apk --release` 通过。
- [ ] 按 `docs/demo_cases.md` 完成一轮端到端手工演示。
- [ ] 录制 3-5 分钟演示视频。
- [ ] `.env`、API key、本地客户端配置未提交。
- [ ] `data/external/`、`data/processed/` 未提交。

---

## 八、已知限制说明

- 当前商品数据为 Mock/公开样例数据集转换结果，不代表真实电商实时价格。
- 不进行电商爬虫或绕过平台规则的数据采集。
- 真实 LLM 调用需要用户在客户端本地配置 API key、Base URL 和模型名/EP。
- 若评委无法配置真实 LLM，可使用 Mock 模式完整验证主链路。
