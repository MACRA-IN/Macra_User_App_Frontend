# Notification Service Specification — Macra Food

## Module: `src/services/api/notificationService.js`

| Method | Endpoint | HTTP | Description |
| :--- | :--- | :--- | :--- |
| `getNotifications()` | `/notifications` | `GET` | Retrieves user notification feed |
| `markAsRead(id)` | `/notifications/:id/read` | `POST` | Marks specific notification as read |
| `markAllAsRead()` | `/notifications/read-all` | `POST` | Clears all unread badges |
