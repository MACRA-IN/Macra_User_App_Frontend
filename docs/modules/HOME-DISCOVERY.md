# Home & Product Discovery — Macra Food

---

## 1. Overview & Strategy

The Home Screen (`src/app/home.js`) is the primary landing and discovery engine for Macra Food. Built with inspiration from modern high-engagement food apps (benchmarked against Swish interactions), it combines clean nutrition transparency with high-velocity ordering pathways.

The screen dynamically branches into two distinct experiences based on authentication state while sharing a unified layout engine.

---

## 2. Key Screen Modules

### A. Emerald Canopy Sunburst & Delivery Header
- **Top Canopy Gradient**: Radiant emerald backdrop (`#059669` $\rightarrow$ `#047857`) blending seamlessly into the screen.
- **Delivery Visibility**: Prominent **24 Mins** estimated delivery badge with active Hyderabad Hub indicator (*"Home • Madhapur"*).
- **Search & Global VEG Toggle Switch**: Integrated search input accompanied by an interactive sliding VEG toggle switch. When turned ON, the entire app switches to **100% Pure Vegetarian mode**, reactively filtering dishes across the Home Screen (Featured, Popular, Recommended), the Catalogue, and Search. Toggling OFF restores all balanced dishes. When active, an informative Pure Veg banner is rendered with a 1-tap "Show All" reset.

### B. 3D Promotional Discount Ticket (`TRY50`)
- **Visual Design**: Alpha-blended 3D gold ticket graphic announcing *"50% OFF UNLOCKED — FREE DELIVERY"*.
- **Interaction**: Tap to apply promo code `TRY50` directly to checkout.
- **Accents**: 3D food and delivery scooter accents evoking fast cloud kitchen fulfillment.

### C. Seamless 2-Row Food Categories Rail (Independent Single-Row Scrolling)
- **Independent Single-Row Horizontal Scroll**: Each category row operates on its own dedicated `ScrollView` (`horizontal`, `showsHorizontalScrollIndicator={false}`), allowing diners to swipe and scroll Row 1 or Row 2 independently without affecting the other row.
- **Categorization**: 10 nutrition-tuned categories split across the two independent rows:
  - *Row 1*: All Meals, Protein Bowls, Keto & Low Carb, Balanced Plates, Burgers & Wraps.
  - *Row 2*: Mexican & Salads, Power Breakfast, Shakes & Fuel, Cold Refreshers, Clean Sweets.
- **Blending**: Circular 60x60 transparent dish presentations blending into the background canvas with zero harsh borders or drop-shadow bubbles.
- **Navigation**: Tapping any category filters the catalogue view (`/catalogue?categoryId=...`).

### D. Multi-Column Responsive Dish Grids
- **Adaptive Breakpoints**:
  - $\ge 1280\text{px}$: 4 dishes per row (`width: 25%`)
  - $1024\text{px} - 1279\text{px}$: 3 dishes per row (`width: 33.333%`)
  - $768\text{px} - 1023\text{px}$: 2 dishes per row (`width: 50%`)
  - $< 768\text{px}$: 1 dish per row (`width: 100%`)
- **Curated Sections**:
  - `Chef's Featured Picks`: High-demand balanced meals cooked fresh daily.
  - `Popular in Hyderabad`: Frequently ordered meals in the assigned kitchen hub.
  - `Recommended For You`: Macro-tuned recommendations matching customer fitness goals.

---

## 3. Dual Experience: Guest vs. Authenticated

| Feature | Guest Experience | Authenticated Member Experience |
| :--- | :--- | :--- |
| **Header Status** | Guest exploration banner | Personal greeting (*"Hello, Arjun! Goal: High Protein Nutrition"*) |
| **Promotions** | Welcome discounts & first-order offers (`TRY50`) | Personalized member rewards and loyalty tiers |
| **Orders Rail** | Hidden | "Recently Ordered" quick 1-tap re-order rail |
| **Cart Persistence** | Guest cart stored locally in Zustand | Member cart synced across devices |
| **Checkout Action** | Prompts OTP sign-in before payment | Direct address selection and online payment |

---

## 4. Performance & Micro-Interactions

- **Snappy Transitions**: Screen loads with 200ms `FadeInView` transition.
- **Stagger Animation**: Dish grids animate with 28ms staggers for immediate visual feedback.
- **Offline Resilience**: Automatically falls back to high-resolution local culinary photography if external CDNs fail.
