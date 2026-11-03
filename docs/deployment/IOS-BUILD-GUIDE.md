# iOS Build Guide (EAS) — Macra Food

## 1. Prerequisites
- Apple Developer Account with distribution certificates.
- EAS CLI configured with app credentials.

## 2. Build Commands
```bash
# Build iOS Simulator / Ad-Hoc build
eas build --platform ios --profile preview

# Build iOS Archive (IPA) for Apple App Store / TestFlight
eas build --platform ios --profile production
```
