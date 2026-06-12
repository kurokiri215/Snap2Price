# Snap2Price Android APK

This directory contains the Android release APK prepared for reviewer delivery.

| File | Description |
| --- | --- |
| `snap2price-app-release.apk` | Android release APK copied from `flutter_app/build/app/outputs/flutter-apk/app-release.apk`. |
| `SHA256SUMS.txt` | SHA256 checksum for integrity verification. |

## Install Notes

- Start the backend first according to `docs/demo_runbook.md`.
- In the app settings, set `Backend API base URL` to the reachable backend address.
- Android emulator usually uses `http://10.0.2.2:3000`.
- A physical Android device should use the computer LAN IP, for example `http://192.168.x.x:3000`.

## Build Source

- Source APK path: `flutter_app/build/app/outputs/flutter-apk/app-release.apk`
- Copied on: 2026-06-12
- Verification: existing APK artifact only; Codex did not rerun Flutter/Gradle build commands because project rules require local Flutter verification by the user.
