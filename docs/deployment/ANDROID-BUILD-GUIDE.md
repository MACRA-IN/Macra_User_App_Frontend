# Android Build Guide (EAS) — Macra Food

## 1. Prerequisites
- Node.js 20+, Expo CLI (`npm install -g eas-cli`).
- Android Keystore credentials configured in EAS.

## 2. Build Commands
```bash
# Build Android APK for internal distribution testing
eas build --platform android --profile preview

# Build Android App Bundle (AAB) for Google Play Store release
eas build --platform android --profile production
```
