# Cart & Basket Management — Macra Food

## 1. Overview & Constraints
The Cart module maintains line items and enforces critical business constraints:
- **Single-Kitchen Order Constraint**: All items in a cart must originate from the customer's currently assigned kitchen.
- **Maximum Item Quantity**: Capped at 20 units per line item.
- **Minimum Order Value**: Minimum ₹150.00 subtotal required to proceed to checkout.

## 2. Dynamic Billing Engine
Calculations performed by `useCartStore.js`:
- **Subtotal**: Sum of (dish base price + customization deltas) * quantity.
- **Discount**: Derived from active coupon in `couponRepository`.
- **Packaging Charge**: Tiered based on total item count (₹20 for 1-2, ₹35 for 3-5, ₹50 for 6+).
- **Delivery Fee**: Free for subtotals $\ge$ ₹500; ₹40 otherwise.
- **GST**: Exactly 5% applied to net food subtotal.
- **Total**: `Subtotal - Discount + Packaging + Delivery + GST`.
