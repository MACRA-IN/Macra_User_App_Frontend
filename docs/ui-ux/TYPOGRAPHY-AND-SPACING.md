# Typography & Spacing Scale — Macra Food

---

## 1. Dual-Typeface Font Stack (Figma Aligned) (`src/theme/typography.js`)

Macra Food implements the dual-typeface system recommended by Figma:
1. **Headings Font Family (`typography.headingFontFamily`)**: **`Plus Jakarta Sans`**
   - Applied automatically across all heading variants: `hero`, `title1`, `title2`, `title3`, `h1`, `h2`, `h3`.
   - Modern geometric sans-serif delivering high visual authority, brand distinction, and clean impact.
2. **Body & Normal Texts Font Family (`typography.bodyFontFamily`)**: **`Inter`**
   - Applied automatically across all normal body and caption variants: `bodyLarge`, `body`, `bodySmall`, `caption`, `tiny`.
   - Engineered for supreme reading comfort, balanced x-height, and neutral precision across mobile and desktop displays.

```javascript
// Headings: Plus Jakarta Sans
Platform.select({
  web: '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  ios: '"Plus Jakarta Sans", -apple-system, "SF Pro Display", sans-serif',
  android: '"Plus Jakarta Sans", Roboto, sans-serif',
  default: '"Plus Jakarta Sans", sans-serif',
});

// Normal texts & Body: Inter
Platform.select({
  web: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  ios: '"Inter", -apple-system, "SF Pro Text", sans-serif',
  android: '"Inter", Roboto, sans-serif',
  default: '"Inter", sans-serif',
});
```

### Font Smoothing & Legibility
All text rendered through `<AppText />` applies:
- `-webkit-font-smoothing: antialiased`
- `-moz-osx-font-smoothing: grayscale`
- `textRendering: optimizeLegibility`

---

## 2. Typography Variants Scale

| Variant | Font Size | Line Height | Letter Spacing | Font Weight | Semantic Usage |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **`hero`** | 32px | 38px | `-0.8px` | `800` (Heavy) | Hero banners, splash branding |
| **`title1`** | 24px | 30px | `-0.4px` | `700` (Bold) | Top navigation screen titles |
| **`title2`** | 20px | 26px | `-0.2px` | `700` (Bold) | Section headers ("Food Categories") |
| **`title3`** | 18px | 24px | `-0.2px` | `600` (Semibold)| Dish card headings |
| **`h3`** | 16px | 22px | `-0.1px` | `600` (Semibold)| Modal titles, subheadings |
| **`body`** | 15px | 22px | `0px` | `400` (Regular) | Dish descriptions, ingredients |
| **`caption`** | 13px | 18px | `+0.2px` | `500` (Medium) | Nutrition labels, distance badges |
| **`tiny`** | 11px | 14px | `+0.6px` | `700` (Bold) | Uppercase badges (`NON-VEG`, `CHEF CHOICE`) |

---

## 3. Harmonic Spacing Scale (`src/theme/spacing.js`)

All padding, margins, and gaps adhere to an 8-point geometric progression with a 4-point micro step:

| Token | Pixels | Application |
| :--- | :---: | :--- |
| **`xxs`** | 2px | Micro borders, icon offsets |
| **`xs`** | 4px | Dietary dot margins, badge padding |
| **`sm`** | 8px | Grid item gaps, category item spacing |
| **`md`** | 16px | Standard card interior padding, screen margins |
| **`lg`** | 24px | Section separation, header margins |
| **`xl`** | 32px | Hero module margins |
| **`xxl`** | 48px | Page footer spacing, empty state padding |

---

## 4. Reading Container Rules
- On Desktop viewports ($\ge 1024\text{px}$), main page content is constrained to `maxWidth: 1200px` with `alignSelf: 'center'` to maintain optimal typographic line-lengths and prevent horizontal eye fatigue.
