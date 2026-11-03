# Macra Food — Contemporary Premium Design System

The Macra Food visual design system embodies modern culinary craftsmanship, combining rich dark tones, clean alabaster canvas surfaces, radiant emerald accents, and vibrant appetite-stimulating saffron tones.

---

## 1. Core Design Tenets

1. **Food-First Depth & Polish**: Crisp culinary imagery on subtle alabaster canvas surfaces (`#F8FAFC`) with multi-layered borders and soft card elevations.
2. **Seamless Surface Integration**: Categories and hero promotional banners blend directly into the page backdrop without boxy containers or drop-shadow bubbles.
3. **100% Vector Vector Icon Standard**: Zero unicode emojis and zero raw text arrows (`←`, `→`, `↓`, `+`, `-`) across all screens; standardized exclusively on Lucide vector icons via `AppIcon`.
4. **Nutritional Clarity**: High-visibility capsules for calories, protein, carbs, and fats, empowering health-conscious diners.
5. **Tactile Micro-Delight**: Responsive hover elevations, spring button presses (`pressBounce`), and snappy 200ms screen transitions.

---

## 2. Color Palette & Tokens (`src/theme/colors.js`)

| Token | Hex Value | Semantic Role |
| :--- | :--- | :--- |
| **`primary`** | `#0B132B` | Midnight Navy — Primary brand backgrounds, dark text, headers |
| **`primaryLight`** | `#1E293B` | Charcoal Ink — Secondary headings, card borders, neutral darks |
| **`background`** | `#F8FAFC` | Alabaster — Screen background canvas |
| **`card`** | `#FFFFFF` | Pure White — Elevated card surfaces, popovers, sheets |
| **`accent`** | `#D97706` | Royal Saffron — High-intent CTA buttons, active state indicators |
| **`accentSoft`** | `#FEF3C7` | Soft Amber — Background for active saffron badges and icons |
| **`veg`** | `#059669` | Subtle Mint — Vegetarian dietary indicators, success chips |
| **`nonVeg`** | `#E11D48` | Warm Coral — Non-vegetarian indicators, discount tags, alerts |
| **`forestGreen`**| `#065F46` | Deep Emerald — Canopy sunburst base, high-contrast headings |
| **`textPrimary`**| `#0B132B` | Midnight Navy — Primary body and heading copy |
| **`textSecondary`**| `#64748B` | Slate Grey — Secondary captions, subtitles, timestamps |
| **`textMuted`** | `#94A3B8` | Light Slate — Item counts, disabled labels |
| **`border`** | `#E2E8F0` | Subtle Grey — 1px dividers and card boundaries |

---

## 3. Border Radii Scale (`src/theme/radius.js`)

Macra Food uses modern rounded geometries to distinguish card containers from interactive action pills:

| Token | Size | Application |
| :--- | :---: | :--- |
| **`none`** | 0px | Full-bleed elements |
| **`xs`** | 4px | Dietary dot markers |
| **`sm`** | 6px | Nutrition metric pills |
| **`md`** | 10px | Input fields, category images |
| **`lg`** | 14px | Modal dialogs, banner badges |
| **`xl`** | 20px | Product cards (`ProductCard.js`), hero containers |
| **`pill`** | 9999px | Primary action buttons (`PrimaryButton.js`), quantity steppers, filter chips |

---

## 4. Typography Scale & Optical Letter Spacing (`src/theme/typography.js`)

Implemented using a cross-platform system font stack with antialiased font smoothing:
```javascript
Platform.select({
  web: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Inter", "Segoe UI", Roboto, sans-serif',
  ios: 'System',
  android: 'Roboto',
})
```

| Variant | Font Size | Line Height | Letter Spacing | Weight | Semantic Role |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **`hero`** | 32px | 38px | `-0.8px` | Heavy (800) | Landing page & splash headlines |
| **`title1`** | 24px | 30px | `-0.4px` | Bold (700) | Major screen headers |
| **`title2`** | 20px | 26px | `-0.2px` | Bold (700) | Section titles ("Chef's Featured Picks") |
| **`title3`** | 18px | 24px | `-0.2px` | Semibold (600) | Dish titles in product cards |
| **`body`** | 15px | 22px | `0px` | Regular (400) | Dish descriptions, body copy |
| **`caption`** | 13px | 18px | `+0.2px` | Medium (500) | Nutritional units, kitchen badges |
| **`tiny`** | 11px | 14px | `+0.6px` | Bold (700) | Uppercase badges (`NON-VEG`, `HIGH PROTEIN`) |

---

## 5. Shadows & Elevations (`src/theme/shadows.js`)

| Token | Elevation | Usage |
| :--- | :--- | :--- |
| **`card`** | `shadowOpacity: 0.05, shadowRadius: 10, elevation: 2` | Standard dish cards and list items |
| **`elevated`** | `shadowOpacity: 0.12, shadowRadius: 16, elevation: 6` | Popovers, active bottom sheets, search suggestions |
| **`glow`** | `shadowColor: '#D97706', shadowOpacity: 0.35, shadowRadius: 12` | High-intent saffron CTA buttons |
| **`glowGreen`**| `shadowColor: '#059669', shadowOpacity: 0.35, shadowRadius: 12` | Active emerald status chips & discount tickets |

---

## 6. Vector Icon Standardization (100% Vector Icons)

All icons throughout the application are vector primitives powered by Lucide icons via `<AppIcon />`:
- **Navigation**: `arrow-left`, `arrow-right`, `chevron-right`, `chevron-down`
- **Actions**: `plus`, `minus`, `heart`, `share-2`, `trash-2`
- **Features**: `search`, `shopping-bag`, `clock`, `map-pin`, `shield-check`, `tag`, `zap`
- **Dietary**: `utensils`, `sparkles`, `award`, `package`

Strict policy: **No unicode emojis or raw unicode arrows are permitted in the application codebase.**
