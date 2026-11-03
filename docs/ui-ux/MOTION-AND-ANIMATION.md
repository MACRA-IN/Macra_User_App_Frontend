# Motion & Micro-Interaction Guidelines — Macra Food

The Macra Food motion architecture delivers an instantaneous, native, tactile experience. Animations are purposeful, fast, and respectful of user accessibility preferences.

---

## 1. Core Timing Standards (`src/theme/motion.js`)

| Motion Level | Duration | Purpose |
| :--- | :---: | :--- |
| **Micro / Feedback** | **120ms – 150ms** | Checkbox toggles, stepper clicks (`+`/`-`), heart favorite pops |
| **Screen Transition**| **200ms** | Screen entry, tab switches, modal sliding reveals |
| **Stagger Interval** | **28ms** | Cascading dish grid entries in `StaggerContainer` (capped at 220ms max) |
| **Deliberate** | **300ms** | Order tracking progress bar advances, splash logo unveil |

---

## 2. Spring Physics & Tactile Feedback

### Tactile Press Bounce (`pressBounce`)
Used on interactive cards, action pills, and steppers to provide immediate physical responsiveness:
```javascript
export const pressBounce = (animatedValue, toValue = 0.96) => {
  Animated.spring(animatedValue, {
    toValue,
    tension: 85,
    friction: 7,
    useNativeDriver: Platform.OS !== 'web',
  }).start();
};
```

### Scale Pop (`scalePop`)
Used on favorite heart toggles and cart add buttons:
```javascript
export const scalePop = (animatedValue) => {
  Animated.sequence([
    Animated.timing(animatedValue, { toValue: 1.25, duration: 90, useNativeDriver: true }),
    Animated.spring(animatedValue, { toValue: 1, friction: 4, useNativeDriver: true }),
  ]).start();
};
```

---

## 3. Motion Primitives

### `FadeInView` (`src/components/common/FadeInView.js`)
- Standard entrance component wrapping screen content.
- Snappy **200ms** duration with an **8px slide distance** (`translateY: 8 -> 0`).
- Prevents perceptible layout lag or sluggish navigation.

### Industry-Grade Assembling Method Opening Animation (`src/app/index.js`)
- **Aesthetic**: Deep cool obsidian (`#080D1A`), ice emerald (`#10B981`, `#34D399`), and cool slate (`#94A3B8`).
- **Assembling Motion Mechanics**: 4 nutritional macro brackets converge from the corners with spring physics (`friction: 7, tension: 40`), locking into the central brand core.
- **Precision Calibration Ring**: Dashed orbital ring with 4 alignment notches rotates into lock position simultaneously.
- **Luminous Docking Core**: Center jewel emits a clean cool pulse upon convergence, triggering the upward reveal of the **M A C R A** wordmark and expanding divider line.

### `StaggerContainer` (`src/components/common/StaggerContainer.js`)
- Used for category rails and product grids.
- **28ms** stagger interval per item.
- Creates an energetic, fluid cascade that settles within 220ms regardless of list length.

---

## 4. Accessibility & Reduced Motion

Macra Food checks `AccessibilityInfo.isReduceMotionEnabled()`:
- When reduced motion is requested by the operating system, entrance translations are zeroed and durations are collapsed to 0ms.
- Spring scaling effects are converted to simple opacity shifts.
