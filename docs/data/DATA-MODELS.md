# Data Models & Entity Schemas — Macra Food

## 1. Core Domain Entities

### 1.1 Customer (`UserProfile`)
```typescript
interface UserProfile {
  id: string;                    // UUID
  phone: string;                 // "+919876543210"
  name: string;                  // "Aarav Sharma"
  email?: string;                // "aarav@example.com"
  dietaryPreference?: 'ALL' | 'VEG' | 'NON_VEG' | 'VEGAN';
  createdAt: string;             // ISO-8601
}
```

### 1.2 Kitchen (`CloudKitchen`)
```typescript
interface CloudKitchen {
  id: string;                    // "kitchen_indiranagar_01"
  name: string;                  // "Macra Kitchen — Indiranagar"
  address: string;               // "100 Feet Rd, Indiranagar, Bengaluru"
  coordinates: {
    latitude: number;            // 12.9716
    longitude: number;           // 77.5946
  };
  deliveryRadiusKm: number;      // 6.5
  isOpen: boolean;               // true
  prepTimeMinutes: number;       // 20
  rating: number;                // 4.8
}
```

### 1.3 Product (`Dish`)
```typescript
interface Dish {
  id: string;                    // "prod_peri_chicken_bowl"
  name: string;                  // "Flame-Grilled Peri Peri Chicken Bowl"
  description: string;           // "Grilled chicken breast, quinoa, charred corn..."
  price: number;                 // 349 (in INR)
  imageUrl: string;              // "https://images.unsplash.com/..."
  category: string;              // "bowls"
  dietary: 'VEG' | 'NON_VEG' | 'VEGAN';
  nutrition: {
    calories: number;            // 480 (kcal)
    protein: number;             // 42 (g)
    carbs: number;               // 38 (g)
    fats: number;                // 14 (g)
  };
  customizationGroups: CustomizationGroup[];
}
```

### 1.4 Order (`OrderSummary`)
```typescript
interface OrderSummary {
  id: string;                    // "ORD-9482"
  customerId: string;
  kitchenId: string;
  items: CartItem[];
  billing: {
    subtotal: number;
    discount: number;
    packagingFee: number;
    deliveryFee: number;
    gst: number;
    total: number;
  };
  deliveryAddress: Address;
  payment: {
    method: 'UPI' | 'CARD' | 'NET_BANKING';
    status: 'PAID' | 'PENDING' | 'FAILED';
    transactionId: string;
  };
  status: 'placed' | 'confirmed' | 'preparing' | 'out_for_delivery' | 'delivered' | 'cancelled';
  createdAt: string;
  estimatedDeliveryTime: string;
}
```
