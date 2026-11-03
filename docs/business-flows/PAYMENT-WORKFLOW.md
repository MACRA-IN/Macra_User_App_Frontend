# Digital Payment Workflow — Macra Food

## 1. Prepaid Flow Architecture
```mermaid
sequenceDiagram
    autonumber
    actor Customer
    participant UI as PaymentMethodsScreen
    participant Repo as paymentRepository
    participant Gateway as Mock Payment Gateway

    Customer->>UI: Selects Payment Mode (UPI / Card)
    UI->>Repo: initiatePayment({ orderId, amount, method })
    Repo->>Gateway: Create checkout session
    Gateway-->>Repo: Return session token
    Repo-->>UI: Navigates to /payment-processing
    Note over UI,Gateway: Simulates payment verification (2.5s)
    Gateway-->>Repo: Webhook: PAYMENT_SUCCESS
    Repo-->>UI: Navigates to /payment-success
```
