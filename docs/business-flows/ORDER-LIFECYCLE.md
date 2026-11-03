# Order Lifecycle State Machine — Macra Food

## 1. State Transitions
```mermaid
stateDiagram-v2
    [*] --> placed: Customer Pays
    placed --> confirmed: Kitchen Manager Acknowledges
    confirmed --> preparing: Chef Begins Assembly
    preparing --> out_for_delivery: Rider Collects Thermal Bag
    out_for_delivery --> delivered: Doorstep Drop-off & OTP
    delivered --> [*]

    placed --> cancelled: Customer Cancels (< 60s)
    confirmed --> cancelled: Kitchen Rejects (Out of Stock)
    cancelled --> [*]: Full Refund Initiated
```
