# Business Requirements & Logic Rules — Macra Food

This document establishes the official functional and non-functional requirements governing the Macra Food customer application.

---

## 1. Functional Requirements

### FR-01: Authentication & Identity
1. Customers authenticate via a 10-digit mobile phone number and a 6-digit One-Time Password (OTP).
2. The mock environment accepts any 6-digit OTP (e.g., `123456`) for development testing.
3. If a mobile number does not exist in the customer database, an account is automatically provisioned during OTP verification.
4. Guest browsing is permitted for the Dashboard, Search, and Food Catalogue. Adding items to cart, proceeding to checkout, viewing active orders, or updating profiles requires authentication.

### FR-02: Geolocation & Automatic Kitchen Assignment
1. The customer's delivery location must be determined via device GPS coordinates or manual search selection.
2. Based on the selected latitude and longitude, the system queries the `kitchenRepository` to identify all active cloud kitchens whose delivery radius covers the coordinates.
3. The nearest eligible kitchen is automatically assigned. **Customers cannot manually override or select their preparation kitchen.**
4. If no kitchen covers the coordinates, the application transitions to the `Delivery Unavailable` screen and allows the customer to submit a `Request Macra Store` petition.

### FR-03: Cart Constraints & Multi-Kitchen Guard
1. A cart can only contain items prepared by **one single assigned kitchen**.
2. If a customer changes their delivery address after adding items to the cart, and the new address maps to a *different* kitchen, the system prompts the customer with a modal: *"Changing your address switches your kitchen. Your current basket will be cleared. Do you wish to proceed?"*
3. The cart quantity per item cannot exceed 20 units.
4. Minimum order value for checkout is ₹150.00.

### FR-04: Pricing, Taxes & Billing Architecture
1. All dish prices are configured in Indian Rupees (INR, ₹).
2. Goods and Services Tax (GST) is calculated at exactly **5.00%** on the post-discount food subtotal.
3. Packaging fee is calculated dynamically based on item count:
   - 1 to 2 items: ₹20.00
   - 3 to 5 items: ₹35.00
   - 6+ items: ₹50.00
4. Delivery fee is tiered:
   - Free for orders with food subtotal $\ge$ ₹500.00.
   - ₹40.00 standard delivery fee for orders below ₹500.00.
5. Promotional coupons apply discounts directly to the food subtotal before GST calculation.

### FR-05: Payment Methods
1. **Prepaid Digital Only**: Credit Cards, Debit Cards, UPI (Google Pay, PhonePe, Paytm, Cred), and Net Banking are supported.
2. **Cash on Delivery (COD)** is strictly disabled across all kitchens to streamline rider operations and ensure food hygiene standards.

---

## 2. Non-Functional Requirements

| Metric | Target | Rationale |
| :--- | :--- | :--- |
| **Initial Load Time (Web)** | < 1.8 seconds | Fast conversion on mobile web landing. |
| **Screen Transition Latency** | < 16ms (60 fps) | Native animation smoothness without thread blocking. |
| **Offline Resilience** | Graceful degradation | Cached cart state and toast notification on network drop. |
| **Accessibility** | WCAG 2.1 Level AA | Minimum 4.5:1 color contrast ratio across all UI text. |
| **Device Responsiveness** | Seamless 320px to 2560px | Responsive container layouts with desktop navigation headers. |

---

## 3. Strict Business Rules Matrix

```mermaid
flowchart TD
    A[Customer Selects Address] --> B{Within Kitchen Delivery Radius?}
    B -- No --> C[Display Delivery Unavailable Screen]
    C --> D[Offer 'Request Macra Store' Form]
    B -- Yes --> E[Auto-Assign Nearest Active Kitchen]
    E --> F[Display Kitchen-Specific Menu]
    F --> G[Customer Adds Dish to Cart]
    G --> H{Item From Same Kitchen?}
    H -- Yes --> I[Update Cart Store & Recalculate Billing]
    H -- No --> J[Prompt: Clear Cart to Switch Kitchen?]
    J -- Confirm --> K[Clear Cart & Add New Dish]
    J -- Cancel --> L[Retain Existing Cart]
```
