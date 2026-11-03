# Location & Kitchen Assignment Routes — Macra Food

## 1. Route Specifications

### 1.1 `/find-neighbourhood` (`src/app/find-neighbourhood.js`)
- **Purpose**: Onboards the customer's delivery area via GPS or manual text search.
- **Actions**:
  - "Use Current Location": Invokes device GPS coordinates via native location APIs.
  - "Search Manually": Filterable list of supported city sectors and neighbourhoods.

### 1.2 `/pin-delivery-spot` (`src/app/pin-delivery-spot.js`)
- **Purpose**: Micro-adjustment of delivery spot on an interactive map.
- **Params**: `lat`, `lng`.
- **UI Elements**: Centered draggable map pin, coordinates display, and "Confirm Pin" CTA.

### 1.3 `/complete-address` (`src/app/complete-address.js`)
- **Purpose**: Captures granular address attributes.
- **Fields**: House / Flat / Block No, Building Name, Street / Sector, Landmark (Optional), Address Tag (`Home`, `Work`, `Other`).

### 1.4 `/checking-neighbourhood` (`src/app/checking-neighbourhood.js`)
- **Purpose**: Animated transition screen executing cloud kitchen allocation algorithms.
- **Resolution**:
  - Matches nearest eligible kitchen $\le 7\text{km}$ radius: pushes to `/location-success?kitchenId=...`.
  - No matching kitchen: pushes to `/delivery-unavailable?areaName=...`.

### 1.5 `/delivery-unavailable` & `/request-macra-store`
- **Purpose**: Provides a high-empathy drop-off state when an address is outside the operational cloud kitchen radius.
- **Expansion Request**: Customers can register their email/phone to receive priority notifications when Macra launches in their sector.
