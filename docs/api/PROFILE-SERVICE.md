# Profile Service Specification — Macra Food

## Module: `src/services/api/profileService.js`

| Method | Endpoint | HTTP | Description |
| :--- | :--- | :--- | :--- |
| `getProfile()` | `/profile` | `GET` | Retrieves authenticated user profile |
| `updateProfile(payload)` | `/profile` | `PATCH` | Updates name, email, dietary preferences |
| `deleteAccount()` | `/profile` | `DELETE`| Requests GDPR-compliant account deactivation |
