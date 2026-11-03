# Master Route Index — Macra Food

This document is the authoritative directory of all **46 route files** (1 Stack Layout, 1 Root Entry, and 44 Screen Routes) in `src/app/`.

---

## 1. Master Route Directory

| # | Route Path | File Location | Functional Domain | Auth Required | Params |
| :-: | :--- | :--- | :--- | :-: | :--- |
| **0** | `/` | `src/app/_layout.js` | Root Layout Navigator | N/A | None |
| **1** | `/index` | `src/app/index.js` | Splash & Session Router | No | None |
| **2** | `/onboarding` | `src/app/onboarding.js` | Welcome & Brand Narrative | No | None |
| **3** | `/login` | `src/app/login.js` | Mobile Number Entry | No | None |
| **4** | `/otp-verification` | `src/app/otp-verification.js` | 6-Digit SMS OTP Entry | No | `phone` |
| **5** | `/find-neighbourhood` | `src/app/find-neighbourhood.js` | GPS / Location Prompt | No | None |
| **6** | `/pin-delivery-spot` | `src/app/pin-delivery-spot.js` | Map Pin Adjustment | No | `lat`, `lng` |
| **7** | `/complete-address` | `src/app/complete-address.js` | House / Flat Details Form | No | `lat`, `lng`, `address` |
| **8** | `/checking-neighbourhood` | `src/app/checking-neighbourhood.js` | Animated Kitchen Finder | No | `lat`, `lng` |
| **9** | `/location-success` | `src/app/location-success.js` | Kitchen Assigned Confirmation | No | `kitchenId` |
| **10** | `/delivery-unavailable` | `src/app/delivery-unavailable.js` | Out of Service Delivery Notice | No | `areaName` |
| **11** | `/request-macra-store` | `src/app/request-macra-store.js` | Expansion Petition Form | No | `areaName` |
| **12** | `/request-success` | `src/app/request-success.js` | Petition Submitted Confirmation | No | None |
| **13** | `/home` | `src/app/home.js` | Main Food Dashboard | No (Guest allowed) | None |
| **14** | `/search` | `src/app/search.js` | Global Dish / Category Search | No | `query` |
| **15** | `/food-categories` | `src/app/food-categories.js` | Category Grid View | No | None |
| **16** | `/product-catalogue` | `src/app/product-catalogue.js` | Filterable Menu Catalogue | No | `categoryId`, `dietary` |
| **17** | `/product-details` | `src/app/product-details.js` | Dish Nutrition & Details | No | `productId` |
| **18** | `/product-customization` | `src/app/product-customization.js` | Add-on & Ingredient Picker | No | `productId`, `cartItemId` |
| **19** | `/favourites` | `src/app/favourites.js` | Bookmarked Dishes | Yes | None |
| **20** | `/cart` | `src/app/cart.js` | Cart Review & Billing | No (Guest allowed) | None |
| **21** | `/edit-cart-item` | `src/app/edit-cart-item.js` | Modify Cart Line Item | No | `itemId` |
| **22** | `/apply-coupon` | `src/app/apply-coupon.js` | Promo Code List & Validation | Yes | None |
| **23** | `/delivery-address-confirmation` | `src/app/delivery-address-confirmation.js` | Final Delivery Address Select | Yes | None |
| **24** | `/checkout` | `src/app/checkout.js` | Order Review & Final Bill | Yes | None |
| **25** | `/payment-methods` | `src/app/payment-methods.js` | UPI / Card / Netbanking Picker | Yes | `orderId`, `amount` |
| **26** | `/payment-processing` | `src/app/payment-processing.js` | Simulated Gateway Loading | Yes | `paymentId` |
| **27** | `/payment-pending` | `src/app/payment-pending.js` | Delayed Gateway Webhook Status | Yes | `paymentId` |
| **28** | `/payment-success` | `src/app/payment-success.js` | Transaction Verified Screen | Yes | `orderId` |
| **29** | `/payment-failed` | `src/app/payment-failed.js` | Payment Failure & Retry Screen | Yes | `error`, `orderId` |
| **30** | `/order-tracking` | `src/app/order-tracking.js` | Real-time Stepper & Rider Map | Yes | `orderId` |
| **31** | `/order-history` | `src/app/order-history.js` | Past Orders & Reorder CTA | Yes | None |
| **32** | `/order-details` | `src/app/order-details.js` | Detailed Invoice & Itemization | Yes | `orderId` |
| **33** | `/cancel-order` | `src/app/cancel-order.js` | Cancellation Reason Form | Yes | `orderId` |
| **34** | `/cancel-success` | `src/app/cancel-success.js` | Refund Notice & Confirmation | Yes | `orderId` |
| **35** | `/profile` | `src/app/profile.js` | Customer Account Overview | Yes | None |
| **36** | `/edit-profile` | `src/app/edit-profile.js` | Update Name & Email Form | Yes | None |
| **37** | `/addresses` | `src/app/addresses.js` | Saved Address Management | Yes | None |
| **38** | `/add-address` | `src/app/add-address.js` | Create New Delivery Address | Yes | None |
| **39** | `/edit-address` | `src/app/edit-address.js` | Update Existing Address | Yes | `addressId` |
| **40** | `/notifications` | `src/app/notifications.js` | Notification Activity Inbox | Yes | None |
| **41** | `/support` | `src/app/support.js` | Customer Help Center | No | None |
| **42** | `/contact-support` | `src/app/contact-support.js` | Ticket Submission Form | Yes | None |
| **43** | `/faq` | `src/app/faq.js` | Frequently Asked Questions | No | None |
| **44** | `/privacy-policy` | `src/app/privacy-policy.js` | Legal Privacy Documentation | No | None |
| **45** | `/terms-of-service` | `src/app/terms-of-service.js` | Legal Terms & Conditions | No | None |
