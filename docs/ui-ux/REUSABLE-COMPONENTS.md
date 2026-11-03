# Reusable UI Primitives & Components — Macra Food

The Macra Food component library provides modular, highly accessible, multiplatform building blocks designed for high performance on React Native, iOS, Android, and Web.

---

## 1. Core Primitives

### `ProductCard` (`src/components/common/ProductCard.js`)
The cornerstone culinary presentation card:
- **Responsive Layout**: Adapts automatically to 1, 2, 3, or 4 columns based on viewport.
- **Corner Radii & Borders**: Modern 20px rounded corners (`radius.xl`) with subtle multi-layered borders (`#E2E8F0`).
- **Resilient Image Fallback**: Displays local high-resolution culinary photography (`food-hero.jpg` or `food-auth.jpg`) if external network requests fail or offline.
- **Dietary Badges Overlay**: Floating `VEG` or `NON-VEG` indicator dot, benefit tag (`HIGH PROTEIN`, `CHEF CHOICE`), and interactive heart favorite button.
- **Nutritional Transparency**: Prominent macro metrics breakdown (Calories, Protein, Carbs, Fats).
- **Interactive Action**: Pill-shaped `ADD +` CTA button with tactile micro-spring bounce on press. In-cart state displays vector steppers (`<AppIcon name="minus" />` and `<AppIcon name="plus" />`).

### `AppIcon` (`src/components/common/AppIcon.js`)
- Standardized Lucide vector icon wrapper.
- Accepts `name`, `size`, `color`, and `strokeWidth`.
- Enforces the strict **Zero Unicode Emojis / Zero Raw Arrows** policy across the application.

### `PrimaryButton` (`src/components/common/PrimaryButton.js`)
- High-intent action CTA with `Royal Saffron` (`#D97706`) background and `radius.pill` geometry.
- Supports leading/trailing vector icon props (`icon="arrow-right"`).
- Saffron glow shadow on hover/focus (`shadows.glow`).
- Tactile spring press feedback (`pressBounce`).

### `SecondaryButton` (`src/components/common/SecondaryButton.js`)
- Ghost / outlined button with crisp 1px borders and `radius.pill` geometry.
- Used for secondary actions (e.g., *"Skip / Continue as Guest"*, *"View Details"*).

### `AppText` (`src/components/common/AppText.js`)
- Typographic primitive mapping `variant` prop to typography scale (`hero`, `title1`, `title2`, `title3`, `body`, `caption`, `tiny`).
- Automatically applies optical negative letter spacing for headings and positive tracking for micro tags.
- Injects WebKit font smoothing on web platforms.

### `ScreenContainer` (`src/components/common/ScreenContainer.js`)
- Adaptive root viewport shell.
- Automatically injects `DesktopHeader` and `DesktopFooter` on viewports $\ge 1024\text{px}$.
- Injects mobile bottom navigation bar on viewports $< 768\text{px}$.
- Handles safe area insets on native iOS and Android.

### `FadeInView` & `StaggerContainer`
- Micro-interaction animation primitives.
- `FadeInView`: Snappy 200ms entry with 8px slide distance.
- `StaggerContainer`: 28ms progressive entry per child item for fluid cascades.

---

## 2. Layout & Discovery Components

### `DesktopHeader` (`src/components/layout/DesktopHeader.js`)
- Centered 1200px desktop navigation bar.
- Contains brand identity (`MACRA • FOOD`), delivery hub selector, global search, navigation pills (`Home`, `Menu`, `Orders`, `Favourites`, `Support`), and dynamic cart button with item counter.

### `Two-Row Category Rail` (`src/app/home.js`)
- 10 curated nutrition categories arranged in a 2-row horizontally scrollable rail.
- Transparent circular dish imagery (60x60) blending directly with the background.
- Clean category titles and item counts below each dish.
