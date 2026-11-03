# API Error Handling Architecture — Macra Food

## 1. Standard Error Envelope
All API services and the centralized Axios client conform to a unified error schema:

```json
{
  "success": false,
  "data": null,
  "error": {
    "code": "KITCHEN_CLOSED",
    "message": "The assigned cloud kitchen is currently closed for maintenance.",
    "details": { "opensAt": "2026-10-31T07:00:00Z" }
  },
  "timestamp": "2026-10-31T01:10:00Z"
}
```

## 2. Error Categorization & Handling Policies

| HTTP Status | Error Code | Client Handling Policy |
| :--- | :--- | :--- |
| **400 Bad Request** | `VALIDATION_ERROR` | Highlights invalid form fields via inline UI warnings |
| **401 Unauthorized** | `UNAUTHORIZED` | Clears local session token and redirects to `/login` |
| **403 Forbidden** | `FORBIDDEN` | Displays permission restriction alert |
| **404 Not Found** | `NOT_FOUND` | Renders domain-specific empty/unavailable state |
| **409 Conflict** | `KITCHEN_MISMATCH` | Triggers "Clear cart to switch kitchen" modal |
| **500 Server Error** | `INTERNAL_ERROR` | Displays friendly toast: *"Something went wrong. Please try again."* |
