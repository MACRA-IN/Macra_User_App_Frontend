# Payment Service Specification — Macra Food

## Module: `src/services/api/paymentService.js`

| Method | Endpoint | HTTP | Description |
| :--- | :--- | :--- | :--- |
| `createPaymentSession(orderId)`| `/payments/session` | `POST` | Creates Razorpay/Stripe checkout session |
| `verifyPayment(payload)` | `/payments/verify` | `POST` | Verifies gateway cryptographic signature |
| `getPaymentMethods()` | `/payments/methods` | `GET` | Lists active digital payment gateways |
