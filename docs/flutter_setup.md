# Flutter 开发环境配置指南（Windows）

> 本指南用于在 Windows 11 上配置本项目需要的 Flutter 环境。当前仓库的 `flutter_app/` 需要等 `flutter` 命令可用后再创建。

---

## 配置目标

至少满足以下命令可运行：

```powershell
flutter --version
flutter doctor -v
flutter devices
```

如果只先开发 Flutter Web：

- 必需：Flutter SDK、Git、Chrome
- 可暂缓：Android Studio、Android SDK、Android 模拟器

如果需要构建 Android APK：

- 必需：Flutter SDK、Android Studio、Android SDK、Android SDK Command-line Tools、Android SDK Build-Tools
- 需要执行：`flutter doctor --android-licenses`

---

## 一、安装清单

| 工具 | 用途 | Web 是否必需 | Android APK 是否必需 |
|-----|------|--------------|----------------------|
| Flutter SDK | Flutter 核心框架 | 必需 | 必需 |
| Git | Flutter SDK 和依赖解析 | 必需 | 必需 |
| Chrome | Flutter Web 调试 | 必需 | 推荐 |
| Android Studio | Android 开发和 SDK 管理 | 可暂缓 | 必需 |
| Android SDK | Android 构建工具链 | 可暂缓 | 必需 |
| VS Code + Flutter 插件 | 代码编辑器 | 推荐 | 推荐 |
| Node.js 20.x | 后端开发 | 已配置 | 已配置 |

---

## 二、安装 Flutter SDK

### 方法 A：官方安装（推荐）

1. 打开 Flutter Windows 官方安装页：
   <https://docs.flutter.dev/get-started/install/windows>

2. 下载最新 stable 版本的 Windows SDK 压缩包。

3. 解压到固定目录，例如：

   ```text
   C:\flutter
   ```

4. 把 Flutter 加到用户 `Path`：

   - 打开“系统属性” -> “高级” -> “环境变量”
   - 在“用户变量”的 `Path` 中添加：

     ```text
     C:\flutter\bin
     ```

5. 关闭并重新打开 PowerShell，验证：

   ```powershell
   flutter --version
   flutter doctor -v
   ```

### 方法 B：临时添加 PATH（只对当前 PowerShell 有效）

如果只是临时验证，不想马上修改系统环境变量：

```powershell
$env:Path = "C:\flutter\bin;$env:Path"
flutter --version
```

### 方法 C：PowerShell 永久添加 PATH

如果你确认 Flutter 解压在 `C:\flutter`，可以用：

```powershell
$flutterBin = "C:\flutter\bin"
$userPath = [Environment]::GetEnvironmentVariable("Path", "User")
if ($userPath -notlike "*$flutterBin*") {
  [Environment]::SetEnvironmentVariable("Path", "$userPath;$flutterBin", "User")
}
```

执行后重新打开 PowerShell。

---

## 三、安装 Android 工具链（用于 APK）

如果只做 Web，可以先跳过本节。

1. 下载 Android Studio：
   <https://developer.android.com/studio>

2. 在 Android Studio 中安装：

   - Android SDK
   - Android SDK Command-line Tools
   - Android SDK Build-Tools
   - Android Emulator

3. 如 Flutter 未自动识别 Android Studio，执行：

   ```powershell
   flutter config --android-studio-dir="C:\Program Files\Android\Android Studio"
   ```

4. 接受 Android 许可：

   ```powershell
   flutter doctor --android-licenses
   ```

5. 再次检查：

   ```powershell
   flutter doctor -v
   ```

---

## 四、配置中国大陆网络镜像（可选）

如果 Flutter 下载依赖很慢，可以在当前 PowerShell 中临时设置：

```powershell
$env:PUB_HOSTED_URL="https://pub.flutter-io.cn"
$env:FLUTTER_STORAGE_BASE_URL="https://storage.flutter-io.cn"
```

也可以设置为用户环境变量：

```powershell
[Environment]::SetEnvironmentVariable("PUB_HOSTED_URL", "https://pub.flutter-io.cn", "User")
[Environment]::SetEnvironmentVariable("FLUTTER_STORAGE_BASE_URL", "https://storage.flutter-io.cn", "User")
```

---

## 五、验证 Flutter Web

Flutter 命令可用后，可以先用临时目录验证 Web：

```powershell
flutter create test_app
cd test_app
flutter devices
flutter run -d chrome
```

看到 Chrome 中出现 Flutter 示例页面，即表示 Web 开发环境可用。

---

## 六、验证 Android 模拟器

如果需要 APK 或真机调试：

1. 打开 Android Studio
2. 打开 `More Actions` -> `Virtual Device Manager`
3. 创建模拟器，推荐 Pixel 5 或 Pixel 6
4. 选择 Android 13/API 33 或更高版本镜像
5. 启动模拟器
6. 执行：

```powershell
flutter devices
flutter run -d android
```

---

## 七、常见问题

### `flutter` 命令找不到

- 确认 `C:\flutter\bin` 已加入用户或系统 `Path`
- 关闭并重新打开 PowerShell
- 执行：

  ```powershell
  where.exe flutter
  ```

### `flutter doctor` 提示 Android licenses 未接受

执行：

```powershell
flutter doctor --android-licenses
```

### Android SDK 路径未识别

常见 SDK 路径：

```text
C:\Users\<用户名>\AppData\Local\Android\Sdk
```

可执行：

```powershell
flutter config --android-sdk="C:\Users\<用户名>\AppData\Local\Android\Sdk"
```

### Web 能运行但 Android 不行

这通常不影响当前项目的 Web 联调。可以先完成 Flutter Web，后续再补 Android SDK 和 APK 构建。

---

## 八、本项目下一步

当以下命令可运行后，通知 AI 代理继续：

```powershell
flutter --version
flutter doctor -v
```

AI 将执行：

```powershell
flutter create flutter_app
cd flutter_app
flutter analyze
flutter run -d chrome
```

---

## Codex Flutter/Dart 命令禁令

当前项目明确要求：Flutter/Dart 工具链命令必须由用户在本机终端执行，Codex 不得直接运行。

禁止 Codex 直接执行的命令包括：

- `flutter analyze`
- `flutter run`
- `flutter build`
- `flutter pub get`
- `flutter test`
- `flutter doctor`
- `dart format`
- `dart analyze`
- `dart pub get`
- `gradlew`
- Android 构建命令
- Chrome 或其他 GUI 启动命令

原因：这些命令在当前 Windows/Codex 环境中可能因为 Flutter lock、进程权限、依赖下载、浏览器启动或 Android 工具链等待而长时间卡住。Codex 只能写出需要用户执行的命令，并根据用户回传结果继续开发。
