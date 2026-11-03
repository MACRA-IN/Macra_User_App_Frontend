# Environment Configuration Guide — Macra Food

## File: `src/config/env.js`

```javascript
export const ENV = {
  apiUrl: process.env.EXPO_PUBLIC_API_URL || 'https://api.macrafood.com/v1',
  useMocks: process.env.EXPO_PUBLIC_USE_MOCKS === 'true' || true,
  environment: process.env.NODE_ENV || 'development',
  version: '1.0.0',
};
```

### Environment Variable Table:
| Variable Name | Default | Options | Description |
| :--- | :--- | :--- | :--- |
| `EXPO_PUBLIC_API_URL` | `https://api.macrafood.com/v1` | Valid HTTPS URL | Backend API gateway host |
| `EXPO_PUBLIC_USE_MOCKS`| `true` | `true` / `false` | Toggles repository mock data vs real Axios HTTP |
| `EXPO_PUBLIC_ENV` | `development` | `development` / `production` | Log verbosity and telemetry |
