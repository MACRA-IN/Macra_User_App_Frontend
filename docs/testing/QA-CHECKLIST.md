# Manual QA Checklist — Macra Food

---

## 1. Core Functional Scenarios
- [x] **Guest User Experience**: Guests can browse Home, Categories, Food Catalogue, and Dish Details without being forced to authenticate.
- [x] **Guest Cart Persistence**: Adding items as a guest retains them in `useCartStore`; prompts OTP login before order review.
- [x] **OTP Authentication**: Phone number with Indian code (+91) receives OTP; 6-digit verification succeeds and updates user profile state.
- [x] **Kitchen Auto-Allocation**: Madhapur Hub assigned for Hyderabad geofence (2.1 km, ~24 mins delivery estimate).
- [x] **Single-Kitchen Rule**: Cart detects and warns if items from another cloud kitchen are added.
- [x] **Dish Customizations**: Extra protein/base selections immediately re-calculate item subtotal.
- [x] **Billing Breakdown**: Dynamic item subtotal, coupon deduction (`MACRA100` / `TRY50`), delivery fee, eco-packaging fee, and 5% GST calculate accurately.
- [x] **Online Payments Only**: Strictly NO Cash on Delivery permitted. Digital simulation handles Success, Failure, and Pending.
- [x] **Live Order Tracking**: Real-time 7-stage order lifecycle tracking with simulated rider movement.

---

## 2. Visual & Interaction Quality Scenarios
- [x] **Emerald Canopy Sunburst**: Blends smoothly from the top mobile status area down through search and location to the promotional coupon stage.
- [x] **3D 50% OFF UNLOCKED Ticket**: Displays `TRY50` voucher code with free delivery tag and smooth press feedback.
- [x] **Two-Row Food Categories**: Seamless transparent circular presentations (60x60) blending into the background canvas with zero harsh borders or drop-shadow bubbles.
- [x] **Multi-Column Grid Responsiveness**:
  - Wide Desktop ($\ge 1280\text{px}$): 4 dishes per row.
  - Desktop ($1024\text{px} - 1279\text{px}$): 3 dishes per row.
  - Tablet ($768\text{px} - 1023\text{px}$): 2 dishes per row.
  - Mobile ($< 768\text{px}$): 1 dish per row.
- [x] **100% Vector Lucide Icons**: Zero unicode emojis or raw unicode arrows (`←`, `→`, `↓`, `+`, `-`) across all screens.
- [x] **Tactile Micro-Springs**: Pill buttons, steppers, and favorites animate with `pressBounce` and `scalePop`.
- [x] **Offline Image Resilience**: Product cards and product details display local culinary assets (`food-hero.jpg` / `food-auth.jpg`) if offline or CDN fails.
- [x] **Verified Screenshot Suite**: All 11 platform screenshots in `screenshots/` captured cleanly with zero visual artifacts.
