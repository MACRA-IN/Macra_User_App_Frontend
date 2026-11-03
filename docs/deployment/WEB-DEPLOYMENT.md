# Web Deployment Guide — Macra Food

## 1. Static Export Build
```bash
cd Macra_User_Frontend
npm run export:web # or npx expo export --platform web
```

## 2. Hosting Recommendations
- **Vercel / Netlify / AWS CloudFront + S3**:
  - Root directory: `dist/`
  - SPA Rewrites: All routes (`/*`) rewrite to `/index.html` to support Expo Router client-side path handling.
