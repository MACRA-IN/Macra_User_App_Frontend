# Coupons & Offers Module — Macra Food

## 1. Overview
Enables promotional discount codes to drive customer retention and order volume.

## 2. Coupon Validation Rules
Handled in `src/repositories/couponRepository.js`:
- `code`: Case-insensitive unique identifier (e.g., `WELCOME50`, `HEALTHY20`).
- `minOrderValue`: Minimum subtotal required for coupon activation.
- `discountType`: `PERCENTAGE` (e.g. 50% up to ₹100) or `FLAT` (e.g. ₹50 off).
- `maxDiscount`: Upper cap on percentage-based discounts.
