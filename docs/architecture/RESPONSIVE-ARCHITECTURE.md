# Responsive Architecture — Macra Food

## 1. Multi-Device Layout Strategy

Macra Food is engineered for universal compatibility across smartphones, tablets, laptops, and ultra-wide desktop monitors from a single, unified codebase.

---

## 2. Breakpoint Grid Specification

Layout breakpoints are defined in standard viewport pixel widths:

| Device Category | Viewport Width ($W$) | Columns | Max Content Width | Navigation Pattern |
| :--- | :--- | :--- | :--- | :--- |
| **Mobile** | $W < 768\text{px}$ | 1 Column | 100% (Fluid) | Top AppHeader + BottomNav |
| **Tablet** | $768\text{px} \le W < 1024\text{px}$ | 2 Columns | $720\text{px}$ | AppHeader + Inline Tab Bar |
| **Desktop** | $1024\text{px} \le W < 1280\text{px}$ | 3 Columns | $960\text{px}$ | Desktop Header + DesktopFooter |
| **Wide Desktop** | $W \ge 1280\text{px}$ | 4 Columns | $1200\text{px}$ | Desktop Header + DesktopFooter |

---

## 3. Responsive Implementation Technique

Screens consume the standard React Native `useWindowDimensions()` hook or the `useResponsive()` layout helper:

```javascript
import { useWindowDimensions } from 'react-native';

export function useResponsive() {
  const { width, height } = useWindowDimensions();

  const isMobile = width < 768;
  const isTablet = width >= 768 && width < 1024;
  const isDesktop = width >= 1024;
  const isWide = width >= 1280;

  const numColumns = isWide ? 4 : isDesktop ? 3 : isTablet ? 2 : 1;
  const containerWidth = isDesktop ? Math.min(width * 0.85, 1200) : '100%';

  return { width, height, isMobile, isTablet, isDesktop, isWide, numColumns, containerWidth };
}
```

---

## 4. Conditional UI Rendering Rules

1. **Navigation Adaptations**:
   - On Mobile ($W < 768\text{px}$), `<BottomNav />` renders fixed at the screen bottom with safe area insets.
   - On Desktop ($W \ge 1024\text{px}$), `<BottomNav />` is hidden; top navigation links and user account dropdowns expand in `<AppHeader />`.
2. **Catalogue Grid**:
   - Dish cards arrange in a fluid CSS-like Flexbox grid with `flexWrap: 'wrap'` and explicit percentage basis minus gutter spacing.
3. **Cart & Checkout Layout**:
   - Mobile displays a stacked layout (cart items first, sticky checkout summary at bottom).
   - Desktop displays a two-column split layout (cart items on left 65%, sticky billing breakdown on right 35%).
