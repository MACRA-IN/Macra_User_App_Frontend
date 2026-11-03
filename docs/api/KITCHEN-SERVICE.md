# Kitchen Service Specification — Macra Food

## Module: `src/services/api/kitchenService.js`

| Method | Endpoint | HTTP | Description |
| :--- | :--- | :--- | :--- |
| `getNearestKitchen(coords)` | `/kitchens/nearest` | `POST` | Locates closest active cloud kitchen |
| `getKitchenDetails(id)` | `/kitchens/:id` | `GET` | Retrieves kitchen status, operating hours, ETA |
| `requestNewKitchen(payload)` | `/kitchens/requests` | `POST` | Submits customer demand petition for new area |
