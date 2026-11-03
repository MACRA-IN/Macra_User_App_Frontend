# Order Service Specification — Macra Food

## Module: `src/services/api/orderService.js`

| Method | Endpoint | HTTP | Description |
| :--- | :--- | :--- | :--- |
| `createOrder(payload)` | `/orders` | `POST` | Creates new order ticket with line items & bill |
| `getOrderDetails(orderId)` | `/orders/:orderId` | `GET` | Fetches order summary, bill, items, and status |
| `getOrderHistory(customerId)`| `/orders/history` | `GET` | Retrieves paginated historical order logs |
| `cancelOrder(orderId, reason)`| `/orders/:orderId/cancel`| `POST` | Cancels order and triggers refund pipeline |
| `trackOrder(orderId)` | `/orders/:orderId/track` | `GET` | Returns current prep stage and rider live coords |
