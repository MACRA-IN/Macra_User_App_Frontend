# Auth Service Specification — Macra Food

## Module: `src/services/api/authService.js`

| Method | Endpoint | HTTP | Description |
| :--- | :--- | :--- | :--- |
| `sendOtp(phone)` | `/auth/send-otp` | `POST` | Requests 6-digit OTP delivery via SMS |
| `verifyOtp(phone, otp)` | `/auth/verify-otp` | `POST` | Verifies OTP and returns user profile + JWT |
| `refreshToken()` | `/auth/refresh` | `POST` | Exchanges refresh token for new access token |
| `logout()` | `/auth/logout` | `POST` | Invalidates server-side session |
