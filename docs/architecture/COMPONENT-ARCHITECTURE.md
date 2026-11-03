# Component Architecture — Macra Food

## 1. Design System Philosophy

The Macra Food UI component architecture follows **Atomic Design** principles, emphasizing composability, accessibility, and pixel-perfect responsiveness across Web, iOS, and Android.

---

## 2. The 6 Reusable Core Primitives

All common components reside in `src/components/common/`:

| Component | File | Responsibilities | Key Props |
| :--- | :--- | :--- | :--- |
| **AppHeader** | `AppHeader.js` | Responsive top bar with location pill, search trigger, cart counter | `title`, `showBack`, `showLocation`, `showCart` |
| **BottomNav** | `BottomNav.js` | Mobile bottom tab bar with spring active indicator and badge count | `activeTab`, `onTabPress` |
| **DesktopFooter** | `DesktopFooter.js` | Multi-column responsive desktop footer with brand details and links | None (stateless layout) |
| **ProductCard** | `ProductCard.js` | Dish presentation card with dietary icon, calorie count, price, Add button | `product`, `onPress`, `onAdd`, `quantity` |
| **KitchenBanner** | `KitchenBanner.js` | Displays assigned kitchen name, operating status, prep time, rating | `kitchen`, `onPress` |
| **StatusBadge** | `StatusBadge.js` | Semantic status tag for order states (`placed`, `preparing`, `delivered`) | `status`, `size` |

---

## 3. Detailed Component Specification: `ProductCard.js`

The `ProductCard` is the central conversion vehicle of the catalogue. It is engineered with:
1. **Web Hover Animations**: Smooth 1.02x scale zoom on desktop pointer hover.
2. **Dietary Indicator**: Green square-dot for Veg, Red triangle-dot for Non-Veg, Leaf for Vegan.
3. **Macro Nutritional Capsule**: Displays KCal and Protein (e.g., `420 kcal • 28g P`) if available.
4. **Stateful Add CTA**: Transforms into a `[-] [qty] [+]` stepper when the item exists in the cart.

```javascript
// Simplified Component Signature
export function ProductCard({
  product,
  quantity = 0,
  onPress,
  onAdd,
  onIncrement,
  onDecrement,
  style,
}) {
  // Renders card with elevation, image, badges, details, and interactive CTA
}
```
