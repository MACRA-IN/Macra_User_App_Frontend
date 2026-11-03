# Navigation Architecture — Macra Food

## 1. Expo Router Framework

Macra Food leverages **Expo Router 54.0.28**, which provides file-based routing built on top of React Navigation. Every file inside `src/app/` maps directly to a navigable route in the application.

---

## 2. Root Navigator Layout (`src/app/_layout.js`)

The root layout configures the native stack navigator with consistent defaults, status bar styles, and transition animations:

```javascript
// src/app/_layout.js
import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
          contentStyle: { backgroundColor: '#F8FAFC' },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="home" options={{ headerShown: false }} />
        <Stack.Screen name="cart" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="product-customization" options={{ presentation: 'modal' }} />
        {/* Additional 40+ screen declarations */}
      </Stack>
    </SafeAreaProvider>
  );
}
```

---

## 3. Screen Hierarchy & Navigation Flows

```mermaid
flowchart TD
    Splash[index.js - Splash] -->|Has Valid Token?| AuthDecision{Token Check}
    AuthDecision -- No --> Onboarding[onboarding.js]
    Onboarding --> Login[login.js]
    Login --> OTP[otp-verification.js]
    OTP --> LocationDetect[find-neighbourhood.js]
    LocationDetect --> PinLocation[pin-delivery-spot.js]
    PinLocation --> CompleteAddr[complete-address.js]
    CompleteAddr --> CheckingKitchen[checking-neighbourhood.js]
    CheckingKitchen -->|Found| LocSuccess[location-success.js]
    CheckingKitchen -->|Unavailable| LocFail[delivery-unavailable.js]
    LocFail --> ReqStore[request-macra-store.js]
    ReqStore --> ReqSuccess[request-success.js]
    LocSuccess --> Home[home.js - Dashboard]
    
    AuthDecision -- Yes --> Home

    subgraph Discovery
        Home --> Search[search.js]
        Home --> Categories[food-categories.js]
        Home --> Catalogue[product-catalogue.js]
        Catalogue --> Details[product-details.js]
        Details --> Customize[product-customization.js]
        Home --> Favourites[favourites.js]
    end

    subgraph Checkout Pipeline
        Details --> Cart[cart.js]
        Cart --> EditItem[edit-cart-item.js]
        Cart --> Coupons[apply-coupon.js]
        Cart --> ConfirmAddr[delivery-address-confirmation.js]
        ConfirmAddr --> Checkout[checkout.js]
        Checkout --> PayMethods[payment-methods.js]
        PayMethods --> PayProcessing[payment-processing.js]
        PayProcessing -->|Success| PaySuccess[payment-success.js]
        PayProcessing -->|Failed| PayFail[payment-failed.js]
    end

    subgraph Order Management
        PaySuccess --> OrderTrack[order-tracking.js]
        Home --> OrderHistory[order-history.js]
        OrderHistory --> OrderDetails[order-details.js]
        OrderDetails --> CancelOrder[cancel-order.js]
        CancelOrder --> CancelSuccess[cancel-success.js]
    end

    subgraph Account & Support
        Home --> Profile[profile.js]
        Profile --> EditProfile[edit-profile.js]
        Profile --> Addresses[addresses.js]
        Addresses --> AddAddr[add-address.js]
        Home --> Notifications[notifications.js]
        Home --> Support[support.js]
        Support --> FAQ[faq.js]
        Support --> Contact[contact-support.js]
    end
```

---

## 4. Deep-Linking & Parameter Passing Conventions

Routes pass transient state using typed URL query parameters handled by `useLocalSearchParams()`:
- `/product-details?productId=prod_101`
- `/product-customization?productId=prod_101&mode=edit&cartItemId=item_9281`
- `/payment-methods?orderId=ORD-9482&amount=420`
- `/order-tracking?orderId=ORD-9482`
- `/order-details?orderId=ORD-9482`
