# Macra Food — Backend API & System Contract
**Document Version:** 1.0.0 (Production Blueprint)  
**Target Audience:** Backend Developers, DevOps Engineers, Cloud Kitchen Admins  
**Frontend Architecture:** React Native + Expo (iOS, Android, Web)  
**Default City:** Hyderabad, Telangana, India  

---

## 1. Architectural Overview & Security Rules

1. **Frontend-Only Decoupling**:
   - The Macra Food mobile and web apps communicate strictly through abstracted service interfaces.
   - Any server integration must implement the exact request/response schemas documented here.
2. **Authentication & Token Handling**:
   - All authenticated endpoints require a Bearer token in the `Authorization` header:  
     `Authorization: Bearer <jwt_or_firebase_id_token>`
3. **Strict Validation Notice**:
   - **Never trust client-submitted prices, delivery fees, or geofence checks**.
   - The backend **must re-calculate** cart subtotals, active coupon discounts, packaging charges, GST, and verify point-in-polygon kitchen assignments at order creation time.
4. **Standard Response Envelopes**:
   ```json
   // Success Response (HTTP 200 / 201)
   {
     "success": true,
     "data": { ... },
     "meta": { "timestamp": "2026-11-11T14:30:00Z" }
   }

   // Error Response (HTTP 4xx / 5xx)
   {
     "success": false,
     "error": {
       "code": "INVALID_OTP",
       "message": "The verification code is incorrect or has expired.",
       "details": {}
     }
   }
   ```

---

## 2. Authentication & Indian SMS DLT Compliance

### 2.1 Telecom Regulatory Authority of India (TRAI) DLT Mandate
SMS OTPs must **never** be dispatched directly from mobile apps. They must be sent from a secure backend through an accredited Indian SMS Gateway (e.g., MSG91, Kaleyra, Twilio India) with approved Distributed Ledger Technology (DLT) registrations:
- **Principal Entity (PE) ID**: Approved Macra Food corporate registration.
- **Sender / Header ID**: `MACRAF` (6 characters alphanumeric).
- **Service Explicit Template ID**: Approved OTP template.
- **Approved SMS Template Format**:  
  `Your Macra Food verification code is {#var#}. Valid for 10 minutes. Please do not share this OTP with anyone. {#app_hash#}`

### 2.2 Endpoints

#### `POST /v1/auth/otp/request`
Dispatches a 6-digit numeric OTP to the customer's phone.

**Request:**
```json
{
  "phone": "+919876543210"
}
```

**Response (HTTP 200):**
```json
{
  "success": true,
  "data": {
    "txnId": "txn_otp_8492019482",
    "retryAfterSeconds": 30,
    "message": "Verification code sent to +91 98765 43210."
  }
}
```

#### `POST /v1/auth/otp/verify`
Verifies the entered 6-digit code and returns a customer session.

**Request:**
```json
{
  "phone": "+919876543210",
  "otp": "482910",
  "txnId": "txn_otp_8492019482"
}
```

**Response (HTTP 200):**
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "customer": {
      "id": "usr_9876543210",
      "uid": "usr_9876543210",
      "phone": "+91 98765 43210",
      "name": "Rohan Sharma",
      "firstName": "Rohan",
      "lastName": "Sharma",
      "email": "rohan.sharma@example.com",
      "isNewUser": false,
      "createdAt": "2026-11-11T12:00:00Z"
    }
  }
}
```

---

## 3. Delivery Zones & Kitchen Assignment (Geofencing)

### 3.1 Firestore Collection: `serviceZones`
The app reads delivery boundaries from `serviceZones` to display polygons and provide instant user feedback.

**Document Schema (`serviceZones/{zoneId}`):**
```json
{
  "id": "zone_madhapur",
  "name": "Madhapur & Hitec City Hub",
  "isActive": true,
  "kitchenId": "kitchen_hyd_madhapur_01",
  "deliveryFee": 35.0,
  "minOrder": 199.0,
  "etaMinutes": 25,
  "polygonCoordinates": [
    [78.360, 17.435],
    [78.405, 17.435],
    [78.405, 17.475],
    [78.360, 17.475],
    [78.360, 17.435]
  ],
  "updatedAt": "2026-11-11T10:00:00Z"
}
```

### 3.2 Endpoint: `POST /v1/zones/validate-location`

> [!IMPORTANT]
> **TODO FOR BACKEND DEVELOPER (CRITICAL SECURITY & DISPATCH REQUIREMENT)**:
> The mobile and web app executes a client-side `@turf/boolean-point-in-polygon` check strictly for immediate UI feedback.
> Because client applications can be tampered with or send forged coordinates, the backend server **MUST independently re-check the delivery coordinates against the active `serviceZones` polygons at order creation time** (`POST /v1/orders`).
> If the coordinates fall outside every active operational zone, the order creation request MUST be rejected with HTTP 422 (`OUTSIDE_ZONE`).

**Request:**
```json
{
  "latitude": 17.4483,
  "longitude": 78.3915
}
```

**Response (HTTP 200):**
```json
{
  "success": true,
  "data": {
    "isServiceable": true,
    "zoneId": "zone_madhapur",
    "kitchenId": "kitchen_hyd_madhapur_01",
    "kitchenName": "Macra Cloud Kitchen 01 (Madhapur Hub)",
    "deliveryFee": 35.0,
    "etaMinutes": 25
  }
}
```

---

## 4. Customer Address Book

### 4.1 Firestore Collection: `users/{uid}/addresses/{addressId}`
**Security Rules**:
```javascript
match /users/{userId}/addresses/{addressId} {
  allow read, write: if request.auth != null && request.auth.uid == userId;
}
```

**Address Document Schema:**
```json
{
  "id": "addr_91823901",
  "label": "Home",
  "flat": "Flat 402, Tower B",
  "floor": "4th Floor",
  "building": "My Home Bhooja",
  "landmark": "Near Bio-Diversity Park",
  "lat": 17.4385,
  "lng": 78.3812,
  "formattedAddress": "Flat 402, Tower B, My Home Bhooja, Madhapur, Hyderabad - 500081",
  "area": "Madhapur",
  "city": "Hyderabad",
  "pincode": "500081",
  "receiverName": "Rohan Sharma",
  "receiverPhone": "9876543210",
  "isDefault": true,
  "createdAt": "2026-11-11T12:00:00Z",
  "updatedAt": "2026-11-11T12:00:00Z"
}
```

---

## 5. Orders & Live Progression

### 5.1 Endpoint: `POST /v1/orders`
Creates a new order ticket, locks inventory, and initiates fulfillment.

**Request:**
```json
{
  "customer": {
    "uid": "usr_9876543210",
    "name": "Rohan Sharma",
    "phone": "+91 98765 43210"
  },
  "kitchenId": "kitchen_hyd_madhapur_01",
  "deliveryAddress": {
    "id": "addr_91823901",
    "street": "Flat 402, My Home Bhooja",
    "area": "Madhapur",
    "city": "Hyderabad",
    "pincode": "500081",
    "latitude": 17.4385,
    "longitude": 78.3812
  },
  "items": [
    {
      "productId": "dish_macro_bowl_01",
      "name": "Macra Gourmet Protein Bowl",
      "quantity": 1,
      "basePrice": 399,
      "customizations": {
        "protein": "Paneer Tikka (Extra 100g)",
        "base": "Quinoa & Brown Rice"
      }
    }
  ],
  "couponCode": "MACRA50",
  "payment": {
    "method": "UPI",
    "gatewayTxnId": "pay_9182049182"
  }
}
```

### 5.2 Real-time Order Tracking: Firestore `orders/{orderId}`
The mobile app subscribes to `orders/{orderId}` using real-time Firestore listeners (`onSnapshot`).

**Order Progression Document Schema:**
```json
{
  "id": "ORD_94821",
  "orderNumber": "MAC-94821",
  "status": "OUT_FOR_DELIVERY",
  "stageKey": "OUT_FOR_DELIVERY",
  "stageIndex": 3,
  "etaMinutes": 12,
  "deliveryPin": "4821",
  "kitchen": {
    "id": "kitchen_hyd_madhapur_01",
    "name": "Macra Cloud Kitchen 01 (Madhapur Hub)",
    "latitude": 17.4483,
    "longitude": 78.3915
  },
  "rider": {
    "id": "rdr_rohan_01",
    "name": "Rohan Kumar",
    "phone": "+91 98765 12345",
    "rating": 4.9,
    "vehicleType": "EV Bike",
    "vehicleNumber": "TS 09 EA 4521"
  },
  "timestamps": {
    "confirmedAt": "2026-11-11T12:05:00Z",
    "cookingAt": "2026-11-11T12:10:00Z",
    "pickupAt": "2026-11-11T12:18:00Z",
    "dispatchedAt": "2026-11-11T12:20:00Z",
    "deliveredAt": null
  }
}
```

---

## 6. Rider Tracking & Masked Calling

### 6.1 Telemetry Document: `orders/{orderId}/riderLocation/current`
The dedicated Rider App updates this document every 3–5 seconds. The Customer App subscribes to render the moving vehicle smoothly.

```json
{
  "latitude": 17.4432,
  "longitude": 78.3861,
  "bearing": 215.0,
  "speedKmph": 28.5,
  "updatedAt": "2026-11-11T12:22:15Z"
}
```

### 6.2 Masked Calling Note
For customer privacy (Swiggy/Zomato compliance), the backend should integrate with a cloud telephony provider (Exotel, Knowlarity) to bridge customer-to-rider calls via virtual numbers.

---

## 7. Directions & Route Service

### `POST /v1/routes/directions`
To prevent leaking Google Cloud Platform Maps API keys in frontend JavaScript bundles, Google Directions API calls must execute on the backend.

**Request:**
```json
{
  "origin": { "latitude": 17.4483, "longitude": 78.3915 },
  "destination": { "latitude": 17.4385, "longitude": 78.3812 }
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "distanceMeters": 3200,
    "durationSeconds": 840,
    "encodedPolyline": "g`~eFv`thN_@a@c@s@..."
  }
}
```

---

## 8. Push Notifications (FCM / APNs)

### 8.1 Device Token Registration: `users/{uid}/devices/{deviceId}`
On login, the app registers its native FCM / APNs token.

```json
{
  "token": "fcm_token_string_here",
  "platform": "android",
  "appVersion": "1.0.0",
  "updatedAt": "2026-11-11T12:00:00Z"
}
```

### 8.2 Push Notification Payload Schema
Backend must dispatch FCM messages using this schema to ensure proper routing in killed, background, and foreground states:

```json
{
  "message": {
    "token": "fcm_device_token",
    "notification": {
      "title": "Out for Delivery",
      "body": "Rohan Kumar is on the way with your Macra meal!"
    },
    "data": {
      "type": "out_for_delivery",
      "orderId": "ORD_94821",
      "route": "/order-tracking"
    },
    "android": {
      "notification": {
        "channel_id": "order-updates",
        "sound": "default",
        "color": "#B8004A"
      }
    }
  }
}
```

---

## 9. Error Codes Standard

| Code | HTTP Status | Meaning |
| :--- | :---: | :--- |
| `INVALID_PHONE` | 400 | Phone number is not a valid 10-digit Indian number. |
| `INVALID_OTP` | 401 | Entered OTP is incorrect or does not match hash. |
| `OTP_EXPIRED` | 401 | OTP validity window (10 mins) has elapsed. |
| `OUTSIDE_ZONE` | 422 | Delivery pin is outside all operational cloud kitchen zones. |
| `KITCHEN_BUSY` | 503 | Cloud kitchen has temporarily halted new orders due to peak load. |
| `PRICE_MISMATCH` | 409 | Menu item prices changed between cart view and checkout. |
| `PAYMENT_FAILED` | 402 | Gateway payment intent authorization declined. |

