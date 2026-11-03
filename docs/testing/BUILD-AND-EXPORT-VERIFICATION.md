# Build & Export Verification — Macra Food

---

## 1. Automated Verification Commands

### A. Run 47-Test Automated Verification Suite
```bash
cd Macra_User_Frontend
npm test
```
- **Result**: 47/47 test suites pass in ~6 seconds.
- **Coverage**: Environmental configs, design tokens, repositories, Zustand stores, location services, catalogue filtering, billing calculations, and zero-emoji static analysis.

### B. Generate Verified Headless Screenshots
```bash
cd Macra_User_Frontend
node generate-verified-screenshots.js
```
- **Result**: Generates all 11 verified screenshots across Desktop (1440px), Tablet (768px), and Mobile (390px) viewports with embedded base64 high-res culinary photography.
- **Output Directory**: `Macra_User_Frontend/screenshots/`.

### C. Production Multiplatform Export
```bash
cd Macra_User_Frontend
npx expo export --output-dir dist_test
```

---

## 2. Multiplatform Verification Results

- **Web Export**: Static HTML and JavaScript assets bundled with WebKit font smoothing and responsive CSS.
- **iOS Native Export**: Hermes bytecode bundle generated cleanly with iOS safe area and system font configurations.
- **Android Native Export**: Hermes bytecode bundle generated cleanly with Android Roboto font bindings and hardware back navigation.
- **Compilation Diagnostics**: Zero syntax errors, zero missing module warnings, zero unhandled promise rejections, zero bundle crashes.
