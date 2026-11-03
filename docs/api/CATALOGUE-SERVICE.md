# Catalogue Service Specification — Macra Food

## Module: `src/services/api/catalogueService.js`

| Method | Endpoint | HTTP | Description |
| :--- | :--- | :--- | :--- |
| `getCategories()` | `/catalogue/categories` | `GET` | Lists active food categories |
| `getProductsByKitchen(id, filters)` | `/catalogue/kitchens/:id/products` | `GET` | Retrieves dishes filtered by category/dietary |
| `getProductDetails(id)` | `/catalogue/products/:id` | `GET` | Returns full nutritional table & add-on groups |
| `searchCatalogue(kitchenId, q)` | `/catalogue/search` | `GET` | Full-text search for dishes and ingredients |
