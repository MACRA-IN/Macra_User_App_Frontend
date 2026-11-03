# Cart Service Specification — Macra Food

## Module: `src/services/api/cartService.js`

| Method | Endpoint | HTTP | Description |
| :--- | :--- | :--- | :--- |
| `syncCart(payload)` | `/cart/sync` | `POST` | Synchronizes local cart with cloud database |
| `validateCart(payload)` | `/cart/validate` | `POST` | Validates kitchen lock, live prices, and stock |
| `applyCoupon(code, subtotal)`| `/cart/coupons/apply` | `POST` | Verifies promo eligibility and discount delta |
