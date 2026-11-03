# Client-Side Validation Rules — Macra Food

| Field / Action | Validation Criteria | Error Message |
| :--- | :--- | :--- |
| **Phone Number** | `^[6-9]\d{9}$` (10 digits) | "Please enter a valid 10-digit mobile number." |
| **OTP** | `^\d{6}$` (6 digits) | "Please enter the complete 6-digit verification code." |
| **Address House No** | Non-empty, min 1 char | "Flat / House / Door number is required." |
| **Building Name** | Non-empty, min 2 chars | "Building or society name is required." |
| **Street / Area** | Non-empty, min 3 chars | "Street or area name is required." |
| **Minimum Order** | Cart Subtotal $\ge$ ₹150.00 | "Minimum order amount is ₹150. Add more items to proceed." |
| **Max Item Quantity**| Quantity per item $\le$ 20 | "Maximum 20 units per dish allowed." |
| **Single Kitchen** | `item.kitchenId === cart.kitchenId`| "Items must be from the same kitchen. Clear cart to switch." |
