# Centralized API Client Architecture — Macra Food

## 1. Axios Configuration (`src/services/api/apiClient.js`)
The centralized Axios instance is configured with timeouts, base headers, and standard interceptors:

```javascript
import axios from 'axios';
import { ENV } from '../../config/env';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const apiClient = axios.create({
  baseURL: ENV.apiUrl, // 'https://api.macrafood.com/v1'
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});
```

## 2. Request & Response Interceptors
- **Request Interceptor**: Retrieves the stored JWT auth token from `AsyncStorage` (or customer store) and injects `Authorization: Bearer <token>`.
- **Response Interceptor**:
  - Unwraps response envelopes.
  - Intercepts HTTP `401 Unauthorized`: Clears authentication storage and emits session termination signals.
  - Catches network timeouts and formats error payloads into standard envelopes.
