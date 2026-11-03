# Order Tracking & Management Routes — Macra Food

## 1. Route Specifications

### 1.1 `/order-tracking` (`src/app/order-tracking.js`)
- **Purpose**: Live multi-step visual order progression tracker.
- **Order States Visualized**:
  1. `placed`: Order received by system.
  2. `confirmed`: Cloud kitchen accepted order.
  3. `preparing`: Chefs are assembling dish.
  4. `out_for_delivery`: Rider picked up order and is en route.
  5. `delivered`: Order completed.
- **Rider Details**: Displays driver name, vehicle number, phone call action, and live map position.

### 1.2 `/order-history` (`src/app/order-history.js`)
- **Purpose**: Historical log of completed and cancelled orders.
- **Actions**: "View Details", "Download Invoice", "One-Click Reorder".

### 1.3 `/cancel-order` & `/cancel-success`
- **Purpose**: Structured cancellation flow allowing customers to cancel orders before the kitchen starts preparation (`placed` or `confirmed` state). Initiates refund processing.
