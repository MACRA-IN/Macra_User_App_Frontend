# Payment Integration Module — Macra Food

## 1. Overview & Supported Rails
Macra Food strictly mandates digital prepaid payments to maintain food hygiene and streamline contact-free rider delivery.

Supported Methods:
- **UPI**: Google Pay, PhonePe, Paytm, CRED, UPI QR.
- **Credit / Debit Cards**: Visa, MasterCard, RuPay, Amex.
- **Net Banking**: All major Indian financial institutions.
- **Cash on Delivery**: Disabled across all cloud kitchens.

## 2. Payment Lifecycle States
`initiated` ──► `processing` ──► `verified` (`payment-success.js`)
                         └──► `failed` (`payment-failed.js`)
