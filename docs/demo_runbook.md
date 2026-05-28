# 演示运行手册

> 用于本地演示 Snap2Price 的 Mock 闭环。当前版本不需要真实火山引擎密钥。

---

## 1. 前置条件

- Flutter SDK 已配置，并通过 `flutter analyze`。
- Node.js 20.x 已安装。
- Windows 已启用 Developer Mode，支持 Flutter 插件符号链接。
- 当前仓库路径：`D:\AI_byte_class`。

---

## 2. 启动后端

```powershell
cd D:\AI_byte_class\backend
npm install
npm run dev
```

健康检查：

```powershell
Invoke-RestMethod http://localhost:3000/api/v1/health
```

应看到：

```json
{
  "status": "ok",
  "aiProvider": "mock",
  "activeAIProvider": "mock"
}
```

---

## 3. 启动 Flutter Web

另开一个 PowerShell：

```powershell
cd D:\AI_byte_class\flutter_app
flutter pub get
flutter analyze
flutter run -d chrome
```

---

## 4. 演示路径

1. 点击“选择图片”或“拍照”。
2. 点击“开始识别”。
3. 查看识别属性、商品列表、智能建议和跨平台比价面板。
4. 点击“查看同款低价”或“热销优先”，验证商品排序和统计刷新。
5. 点击“只看官方店”或“优先看高评分”，验证列表筛选。
6. 输入自然语言筛选，例如：

```text
官方店 评分4.5以上
3000元以内
黑色 Apple
```

7. 点击识别属性中的“类目/品牌/型号”标签，输入新值并应用，验证商品重新检索。

---

## 5. 构建命令

Web 构建：

```powershell
cd D:\AI_byte_class\flutter_app
flutter build web --release
```

已验证 Web 产物路径：

```text
D:\AI_byte_class\flutter_app\build\web
```

Android APK 构建：

```powershell
cd D:\AI_byte_class\flutter_app
flutter build apk --release
```

已验证 APK 产物路径：

```text
D:\AI_byte_class\flutter_app\build\app\outputs\flutter-apk\app-release.apk
```

国内网络环境下，项目已配置：

- Gradle wrapper 使用腾讯云 Gradle 镜像。
- Android Gradle 插件、Google Maven、Maven Central 前置阿里云镜像。
- `kotlin.incremental=false`，规避 Windows 跨盘 Kotlin 增量缓存问题。

若 Flutter 引擎产物下载缓慢，建议配置：

```powershell
setx FLUTTER_STORAGE_BASE_URL "https://storage.flutter-io.cn"
$env:FLUTTER_STORAGE_BASE_URL="https://storage.flutter-io.cn"
```

当前 APK 构建有一个非阻塞警告：`image_picker_android` 使用 Kotlin Gradle Plugin。后续 Flutter 版本可能要求插件迁移到 Built-in Kotlin，升级 `image_picker` 时需要复查。

后端构建：

```powershell
cd D:\AI_byte_class\backend
npm run typecheck
npm run build
```

---

## 6. 已知限制

- 当前 AI 默认为 Mock Provider，火山引擎真实签名客户端尚未接入。
- Mock 数据来自 `data/mock_products.json`，不会访问真实电商平台，也不会执行爬虫。
- Codex 禁止直接运行 Flutter/Dart 工具链命令，包括 `flutter analyze`、`flutter run`、`flutter build`、`flutter pub get`、`flutter test`、`flutter doctor`、`dart format`、`dart analyze`、`dart pub get`、`gradlew`、Android 构建和 Chrome/GUI 启动命令。所有 Flutter 验证命令必须由用户本机执行并回传结果。
- Flutter Web 使用 `http://localhost:3000/api/v1`，部署到线上时需要改为可访问的后端地址。
