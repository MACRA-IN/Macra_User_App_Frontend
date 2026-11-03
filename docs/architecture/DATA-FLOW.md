# Data Flow & State Synchronization — Macra Food

## 1. Overview of Data Flow Dynamics

Macra Food adheres to a strict **unidirectional data flow architecture**. Client state mutation occurs exclusively through declared actions within Zustand stores, which in turn communicate with Repositories.

---

## 2. End-to-End Sequence: Adding a Dish to Cart

The following sequence illustrates the exact execution path when a customer customizes and adds a dish to their cart:

```mermaid
sequenceDiagram
    autonumber
    actor Customer
    participant Screen as ProductDetailsScreen (src/app/product-details.js)
    participant CartStore as useCartStore (src/store/useCartStore.js)
    participant CustStore as useCustomerStore (src/store/useCustomerStore.js)
    participant Repo as cartRepository (src/repositories/cartRepository.js)
    participant Storage as AsyncStorage

    Customer->>Screen: Tap "Add to Cart" with selections
    Screen->>CustStore: Get assignedKitchen.id
    Screen->>CartStore: addItem(dish, customizations, kitchenId)
    
    alt Kitchen Mismatch (Existing items from Kitchen B, Dish from Kitchen A)
        CartStore-->>Screen: Return { conflict: true, existingKitchenId }
        Screen->>Customer: Display "Clear Cart to Switch Kitchen?" modal
        Customer->>Screen: Tap "Confirm Switch"
        Screen->>CartStore: clearCartAndAdd(dish, customizations, kitchenId)
    end

    CartStore->>CartStore: Recalculate Subtotal, GST, Packaging, Total
    CartStore->>Repo: syncCart(items, billing)
    Repo->>Storage: Persist "@macra_cart"
    CartStore-->>Screen: State updated (isUpdating: false)
    Screen->>Customer: Display success toast & animate Cart Badge
```

---

## 3. End-to-End Sequence: Order Placement and Payment

```mermaid
sequenceDiagram
    autonumber
    actor Customer
    participant Checkout as CheckoutScreen (src/app/checkout.js)
    participant PayScreen as PaymentMethodsScreen
    participant OrderRepo as orderRepository
    participant PayRepo as paymentRepository
    participant CartStore as useCartStore

    Customer->>Checkout: Tap "Proceed to Payment"
    Checkout->>PayScreen: Navigate to /payment-methods
    Customer->>PayScreen: Select "UPI / PhonePe" & Tap "Pay ₹420"
    PayScreen->>PayRepo: initiatePayment({ orderId, amount, method })
    PayRepo-->>PayScreen: Return { transactionId, status: "pending" }
    PayScreen->>PayScreen: Navigate to /payment-processing
    
    Note over PayScreen: Simulated gateway response (2.5s delay)
    
    PayScreen->>OrderRepo: createOrder(cartPayload)
    OrderRepo-->>PayScreen: Return { orderId: "ORD-9482", status: "confirmed" }
    PayScreen->>CartStore: clearCart()
    PayScreen->>PayScreen: Navigate to /payment-success?orderId=ORD-9482
```

---

## 4. Cache Invalidation & Data Freshness Policies

| Domain Entity | Invalidation Trigger | Storage Mechanism | Fallback Behavior |
| :--- | :--- | :--- | :--- |
| **Auth Session** | Logout, 401 Unauthorized | `@macra_auth_token` (AsyncStorage) | Redirect to `/login` |
| **Kitchen Assignment** | Address change, GPS change | `@macra_assigned_kitchen` (AsyncStorage) | Re-run allocation engine |
| **Cart Items** | Kitchen mismatch, Order placed | `@macra_cart` (AsyncStorage) | Initialize empty cart |
| **Active Order State** | Order status transition | Polling (10s intervals in tracking screen) | Display last cached status |
