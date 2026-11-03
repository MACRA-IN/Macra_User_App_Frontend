# Location Selection & Automatic Kitchen Assignment — Macra Food

## 1. Overview & Business Model
Macra Food operates a 100% proprietary network of dark/cloud kitchens. To ensure food quality and sub-30 minute delivery, each kitchen has a fixed delivery radius (typically 5–7 km). Customers **never manually select** a kitchen; the platform calculates and binds the best eligible kitchen automatically.

## 2. Technical Workflow
1. **Coordinate Acquisition**: Retrieved via device GPS or manual map pin placement (`pin-delivery-spot.js`).
2. **Reverse Geocoding**: Resolves coordinates to neighborhood, street, and postal code.
3. **Kitchen Assignment Algorithm**:
   - `kitchenRepository.findNearestKitchen({ latitude, longitude })` queries all operational kitchens.
   - Calculates haversine distance; filters kitchens with `isOpen === true` and `distance <= deliveryRadiusKm`.
   - Selects the kitchen with minimum distance.
4. **Resolution Outcomes**:
   - **Eligible Kitchen Found**: Saves kitchen to `useCustomerStore` and navigates to `/location-success`.
   - **No Kitchen Found**: Navigates to `/delivery-unavailable`, offering the `/request-macra-store` petition flow.
