# Food Catalogue & Dietary Filtering — Macra Food

---

## 1. Overview

The Food Catalogue (`src/app/catalogue.js`) provides comprehensive menu exploration across all Macra kitchen preparations with real-time dietary filtering, sorting, and nutritional transparency.

---

## 2. Key Capabilities & Layout

### A. Multi-Column Responsive Grid
- **Wide Desktop ($\ge 1280\text{px}$)**: 4 dishes per row (`width: 25%`).
- **Standard Desktop ($1024\text{px} - 1279\text{px}$)**: 3 dishes per row (`width: 33.333%`).
- **Tablet ($768\text{px} - 1023\text{px}$)**: 2 dishes per row (`width: 50%`).
- **Mobile ($< 768\text{px}$)**: 1 dish per row (`width: 100%`).

### B. Dietary & Goal Filters
- **Global VEG Mode Integration**: Synchronized with the global `useCustomerStore` VEG toggle switch. When activated from Home, Desktop Header, Search, or Catalogue, the catalogue automatically filters strictly for vegetarian preparations (`isVeg: true`).
- **Dietary Segment**: Seamless 1-tap switching between `ALL`, `VEG`, and `NON-VEG` (automatically displaying `100% Pure Veg Active` pill when pure veg mode is switched on).
- **Fitness Category Tabs**: Horizontally scrollable pill tabs for *Protein Bowls*, *Keto & Low Carb*, *Balanced Plates*, *Burgers & Wraps*, etc.
- **Active Tab Styling**: High-contrast active tab state (`backgroundColor: colors.primary` with white text and saffron underline).

### C. Sorting Options
- *Popularity / Relevance*
- *Protein: High to Low* (for fitness-focused customers)
- *Calories: Low to High* (for calorie-deficit plans)
- *Price: Low to High* / *Price: High to Low*

### D. Dish Card Information Architecture
Every catalogue item rendered via `ProductCard` features:
- High-resolution dish photography with local asset fallback.
- Floating dietary dot (`VEG` / `NON-VEG`) and benefit tag (`HIGH PROTEIN`, `KETO FRIENDLY`).
- Nutritional breakdown capsule: **Calories (kcal)**, **Protein (g)**, **Carbs (g)**, **Fats (g)**.
- Price in Indian Rupees (`₹`).
- Pill-shaped `ADD +` button or active quantity stepper (`-` / `+`).
- Heart favorite toggle with scale pop animation.

---

## 3. Offline & CDN Resilience

All catalogue items render reliably even during network outages through fallback asset binding:
- When an external CDN request encounters latency or fails, the card automatically falls back to bundled high-resolution assets (`food-hero.jpg` or `food-auth.jpg`).
- Headless testing suites and screenshot scripts run 100% offline with zero missing image placeholders.
