# Test Strategy & Quality Assurance — Macra Food

## 1. Testing Philosophy
The Macra Food verification strategy ensures robust frontend functionality through automated headless test runs, bundle export verification, and visual regression testing across all platforms.

## 2. Test Execution Layers
1. **Automated Test Runner (`test-runner.js`)**: 47 automated tests verifying core domain logic, repositories, store mutations, billing formulas, and validation rules without requiring heavy browser overhead.
2. **Multiplatform Build Verification**: Automated execution of `npx expo export` verifying that web HTML/JS bundles and native Hermes bytecodes (Android & iOS) build with zero errors.
3. **Headless Chrome Visual Audit**: Automatic rendering of 11 core screens at Mobile (390px), Tablet (768px), and Desktop (1440px) viewports.
