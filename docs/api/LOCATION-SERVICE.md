# Location Service Specification — Macra Food

## Module: `src/services/api/locationService.js`

| Method | Endpoint | HTTP | Description |
| :--- | :--- | :--- | :--- |
| `reverseGeocode(lat, lng)` | `/location/reverse-geocode` | `GET` | Resolves coordinates to formatted address |
| `searchNeighbourhoods(query)`| `/location/search` | `GET` | Auto-completes neighborhood and street names |
| `validateServiceArea(lat, lng)`| `/location/validate-coverage`| `POST`| Checks if location falls in any kitchen radius |
