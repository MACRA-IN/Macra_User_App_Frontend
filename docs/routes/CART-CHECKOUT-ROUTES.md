# Cart & Checkout Pipeline Routes — Macra Food

## 1. Route Specifications

### 1.1 `/cart` (`src/app/cart.js`)
- **Purpose**: Basket inspection, item modification, and billing breakdown.
- **Business Validations**:
  - Enforces minimum order value (₹150.00).
  - Enforces single-kitchen origin.
  - Computes GST (5%), dynamic packaging fee, and delivery fee.

### 1.2 `/apply-coupon` (`src/app/apply-coupon.js`)
- **Purpose**: Coupon discovery and redemption.
- **Validation**: Minimum spend requirement, expiration date, and user eligibility.

### 1.3 `/checkout` (`src/app/checkout.js`)
- **Purpose**: Final pre-payment review summarizing items, delivery address, ETA, and final amount.

### 1.4 `/payment-methods` (`src/app/payment-methods.js`)
- **Payment Options**: UPI (GPay, PhonePe, Paytm), Credit/Debit Cards, Net Banking. Cash on Delivery is disabled.
- **Params**: `orderId`, `amount`.

### 1.5 `/payment-processing`, `/payment-success`, `/payment-failed`
- State-driven screens handling gateway completion, simulated webhooks, and retry recovery.
