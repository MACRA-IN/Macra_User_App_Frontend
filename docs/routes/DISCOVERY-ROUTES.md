# Discovery & Catalogue Routes — Macra Food

## 1. Route Specifications

### 1.1 `/home` (`src/app/home.js`)
- **Purpose**: The primary discovery dashboard of the application.
- **Components Rendered**:
  - `<AppHeader />` with live location and cart counter.
  - `<KitchenBanner />` showcasing active kitchen ETA and prep rating.
  - Promotional carousel banners (e.g., "50% Off First Order", "High-Protein Meals").
  - Food Category horizontal pills (Bowls, Burgers, Salads, Beverages, Keto).
  - "Popular Dishes" and "Chef's Specials" sections using `<ProductCard />`.
  - Responsive `<DesktopFooter />` on desktop viewports.

### 1.2 `/search` (`src/app/search.js`)
- **Purpose**: Real-time debounce search across dish names, ingredients, and categories.
- **Filters**: Vegetarian toggle, calorie threshold sliders, sort by price / rating.

### 1.3 `/product-catalogue` (`src/app/product-catalogue.js`)
- **Purpose**: Comprehensive, multi-filter dish browser.
- **Params**: `categoryId`, `dietary`.
- **Layout**: Dynamic multi-column responsive grid (1 col mobile, 2 col tablet, 3 col desktop, 4 col wide).

### 1.4 `/product-details` & `/product-customization`
- **Purpose**: Detailed dish inspection with full macro-nutritional table (KCal, Protein, Carbs, Fats) and ingredient customization (Base, Protein Choice, Toppings, Dressings).
