# Proposed Backend API Contracts — Macra Food

This document defines the canonical REST endpoints required for the production backend:

## 1. Endpoints Catalog

### `POST /v1/auth/send-otp`
```json
// Request
{ "phone": "+919876543210" }

// Response
{ "success": true, "data": { "message": "OTP dispatched successfully" } }
```

### `POST /v1/auth/verify-otp`
```json
// Request
{ "phone": "+919876543210", "otp": "123456" }

// Response
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": { "id": "usr_948", "phone": "+919876543210", "name": "Aarav Sharma" }
  }
}
```

### `POST /v1/kitchens/nearest`
```json
// Request
{ "latitude": 12.9716, "longitude": 77.5946 }

// Response
{
  "success": true,
  "data": {
    "kitchen": {
      "id": "kt_indiranagar",
      "name": "Macra Kitchen — Indiranagar",
      "distanceKm": 2.3,
      "isOpen": true,
      "prepTimeMinutes": 20
    }
  }
}
```

### `POST /v1/orders`
```json
// Request
{
  "kitchenId": "kt_indiranagar",
  "items": [
    { "productId": "prod_101", "quantity": 2, "customizations": { "base": "quinoa" } }
  ],
  "addressId": "addr_921",
  "paymentMethod": "UPI"
}

// Response
{
  "success": true,
  "data": {
    "orderId": "ORD-9482",
    "status": "placed",
    "total": 420.00
  }
}
```
