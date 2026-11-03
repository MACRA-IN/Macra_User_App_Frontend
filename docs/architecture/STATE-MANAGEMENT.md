# State Management Architecture — Macra Food

## 1. Architectural Strategy: Why Zustand?

Macra Food selects **Zustand 5.0.3** as its primary client state management solution. Zustand delivers key advantages over Redux and React Context:
1. **Zero Provider Hell**: Zustand stores are standalone hooks that can be consumed directly inside components or outside React components (e.g., within API client interceptors).
2. **Selective Rerendering**: Components subscribe only to granular slice selectors (`const items = useCartStore(s => s.items)`), preventing cascading re-renders when unrelated fields mutate.
3. **Minimal Boilerplate**: Actions and mutations are declared alongside state without dispatchers, reducers, or action creators.

---

## 2. Store Specifications

### 2.1 `useCustomerStore` (`src/store/useCustomerStore.js`)

Maintains user identity, authentication status, and active delivery settings:

```javascript
export const useCustomerStore = create((set, get) => ({
  user: null,                   // UserProfile object
  token: null,                  // JWT Bearer token
  isAuthenticated: false,       // Boolean auth flag
  addresses: [],                // Array of saved Address objects
  selectedAddress: null,        // Currently active delivery Address
  assignedKitchen: null,        // Kitchen assigned to selectedAddress
  preferences: {
    dietaryFilter: 'ALL',       // 'ALL' | 'VEG' | 'NON_VEG' | 'VEGAN'
    notificationsEnabled: true,
  },

  setAuth: (user, token) => set({ user, token, isAuthenticated: true }),
  logout: () => set({ user: null, token: null, isAuthenticated: false, selectedAddress: null, assignedKitchen: null }),
  setSelectedAddress: (address) => set({ selectedAddress: address }),
  setAssignedKitchen: (kitchen) => set({ assignedKitchen: kitchen }),
  updatePreferences: (prefs) => set((s) => ({ preferences: { ...s.preferences, ...prefs } })),
}));
```

### 2.2 `useCartStore` (`src/store/useCartStore.js`)

Manages line items, active cloud kitchen locking, and real-time billing calculations:

```javascript
export const useCartStore = create((set, get) => ({
  items: [],                    // Array of CartItem objects
  assignedKitchenId: null,      // String ID of kitchen fulfilling this cart
  appliedCoupon: null,          // Coupon object or null
  subtotal: 0,                  // Sum of line item prices
  discount: 0,                  // Discount amount in INR
  packagingFee: 0,              // Dynamic packaging charge
  deliveryFee: 0,               // Dynamic delivery charge (free over ₹500)
  gst: 0,                       // 5% GST on (subtotal - discount)
  total: 0,                     // Final payable amount in INR

  addItem: (dish, customizations, kitchenId) => {
    // Logic handles kitchen mismatch detection, item deduplication, and billing recalculation
  },
  removeItem: (itemId) => { /* ... */ },
  updateQuantity: (itemId, delta) => { /* ... */ },
  applyCoupon: (coupon) => { /* ... */ },
  removeCoupon: () => { /* ... */ },
  clearCart: () => set({ items: [], assignedKitchenId: null, appliedCoupon: null, subtotal: 0, total: 0 }),
}));
```

### 2.3 `useNotificationStore` (`src/store/useNotificationStore.js`)

Manages in-app transactional and promotional notifications:

```javascript
export const useNotificationStore = create((set, get) => ({
  notifications: [],
  unreadCount: 0,

  setNotifications: (list) => set({
    notifications: list,
    unreadCount: list.filter(n => !n.isRead).length,
  }),
  markAsRead: (notificationId) => {
    const updated = get().notifications.map(n =>
      n.id === notificationId ? { ...n, isRead: true } : n
    );
    set({ notifications: updated, unreadCount: updated.filter(n => !n.isRead).length });
  },
  markAllAsRead: () => {
    const updated = get().notifications.map(n => ({ ...n, isRead: true }));
    set({ notifications: updated, unreadCount: 0 });
  },
}));
```
