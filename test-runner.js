/**
 * Comprehensive Test Suite for Macra Food Application Foundation (Phase 2)
 * Validates Environment, Theme, Components, Repositories, Stores, Routing & Screen Rendering.
 */

const fs = require('fs');
const path = require('path');
const assert = require('assert');
const babel = require('@babel/core');
const jsxPlugin = require('@babel/plugin-transform-react-jsx');
const cjsPlugin = require('@babel/plugin-transform-modules-commonjs');

// Mock react-native and native packages so they don't load Flow syntax in Node
const Module = require('module');
const originalLoad = Module._load;

Module._load = function (request, parent, isMain) {
  if (request === 'react-native') {
    return {
      Platform: {
        OS: 'android',
        select: (obj) => obj.android || obj.default,
      },
      StyleSheet: {
        create: (styles) => styles,
        absoluteFillObject: {},
      },
      Dimensions: {
        get: () => ({ width: 375, height: 812, scale: 2, fontScale: 1 }),
      },
      Animated: {
        Value: class {
          constructor(val) {
            this.val = val;
          }
          setValue(val) {
            this.val = val;
          }
        },
        parallel: () => ({ start: (cb) => cb && cb() }),
        sequence: () => ({ start: (cb) => cb && cb() }),
        timing: () => ({ start: (cb) => cb && cb() }),
        spring: () => ({ start: (cb) => cb && cb() }),
        loop: () => ({ start: () => {}, stop: () => {} }),
        View: (props) => props.children || null,
      },
      Easing: {
        bezier: () => () => {},
        linear: () => {},
        ease: () => {},
      },
      AccessibilityInfo: {
        isReduceMotionEnabled: async () => false,
      },
      View: (props) => props.children || null,
      Text: (props) => props.children || null,
      Image: () => null,
      ScrollView: (props) => props.children || null,
      Pressable: (props) => props.children || null,
      TextInput: () => null,
      ActivityIndicator: () => null,
      KeyboardAvoidingView: (props) => props.children || null,
      RefreshControl: () => null,
      Switch: () => null,
      Modal: (props) => props.children || null,
      Alert: { alert: () => {} },
    };
  }
  if (request === 'react-native-safe-area-context') {
    return {
      SafeAreaView: (props) => props.children || null,
      SafeAreaProvider: (props) => props.children || null,
    };
  }
  if (request === 'expo-status-bar') {
    return { StatusBar: () => null };
  }
  if (request === 'expo-router') {
    return {
      useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {} }),
      useLocalSearchParams: () => ({ phone: '9876543210' }),
      Stack: Object.assign((props) => props.children || null, {
        Screen: () => null,
      }),
    };
  }
  if (request === '@expo/vector-icons' || request.startsWith('@expo/vector-icons/')) {
    const MockIcon = (props) => null;
    return new Proxy({}, {
      get: () => MockIcon,
    });
  }
  if (request === 'react-native-svg') {
    const MockSvgComp = (props) => props.children || null;
    return new Proxy({}, {
      get: () => MockSvgComp,
    });
  }
  if (request === 'lottie-react-native') {
    const MockLottie = (props) => null;
    MockLottie.default = MockLottie;
    return MockLottie;
  }
  if (request === 'expo-location') {
    return {
      requestForegroundPermissionsAsync: async () => ({ status: 'granted', granted: true }),
      requestBackgroundPermissionsAsync: async () => ({ status: 'granted', granted: true }),
      getForegroundPermissionsAsync: async () => ({ status: 'granted', granted: true }),
      hasServicesEnabledAsync: async () => true,
      enableNetworkProviderAsync: async () => {},
      getLastKnownPositionAsync: async () => ({ coords: { latitude: 17.4483, longitude: 78.3915 } }),
      getCurrentPositionAsync: async () => ({ coords: { latitude: 17.4483, longitude: 78.3915 } }),
      reverseGeocodeAsync: async () => [{ street: 'Image Gardens Road', district: 'Madhapur', city: 'Hyderabad', postalCode: '500081' }],
      watchPositionAsync: async (opts, cb) => ({ remove: () => {} }),
      Accuracy: { High: 4, Balanced: 3, Low: 1 },
    };
  }
  if (request === 'expo-network') {
    return {
      getNetworkStateAsync: async () => ({ isConnected: true, isInternetReachable: true, type: 'WIFI' }),
      NetworkStateType: { WIFI: 'WIFI', CELLULAR: 'CELLULAR', ETHERNET: 'ETHERNET', NONE: 'NONE', UNKNOWN: 'UNKNOWN' },
    };
  }
  if (request === '@react-native-community/netinfo') {
    return {
      addEventListener: (cb) => { cb({ isConnected: true, isInternetReachable: true, type: 'wifi' }); return () => {}; },
      fetch: async () => ({ isConnected: true, isInternetReachable: true, type: 'wifi' }),
      useNetInfo: () => ({ isConnected: true, isInternetReachable: true, type: 'wifi' }),
    };
  }
  if (request === 'expo-notifications') {
    return {
      setNotificationHandler: () => {},
      getPermissionsAsync: async () => ({ status: 'granted', granted: true }),
      requestPermissionsAsync: async () => ({ status: 'granted', granted: true }),
      getExpoPushTokenAsync: async () => ({ data: 'ExponentPushToken[mock_test_token]' }),
      getDevicePushTokenAsync: async () => ({ data: 'mock_fcm_token_123', type: 'fcm' }),
      addNotificationReceivedListener: () => ({ remove: () => {} }),
      addNotificationResponseReceivedListener: () => ({ remove: () => {} }),
      scheduleNotificationAsync: async () => 'mock_notif_1',
    };
  }
  if (request === 'expo-device') {
    return {
      isDevice: true,
      brand: 'Device',
      modelName: 'Phone',
    };
  }
  if (request === 'react-native-maps') {
    const MockComp = (props) => props.children || null;
    MockComp.Marker = (props) => props.children || null;
    MockComp.Circle = () => null;
    return {
      default: MockComp,
      MapView: MockComp,
      Marker: MockComp,
      Circle: () => null,
      PROVIDER_GOOGLE: 'google',
    };
  }
  if (request === 'react-native-webview') {
    const MockWebView = (props) => null;
    return {
      default: MockWebView,
      WebView: MockWebView,
    };
  }
  return originalLoad.apply(this, arguments);
};

// Register asset loaders for node test execution
require.extensions['.png'] = function (module) {
  module.exports = 1;
};
require.extensions['.jpg'] = function (module) {
  module.exports = 1;
};

// Register babel transform for local .js files
require.extensions['.js'] = function (module, filename) {
  if (filename.includes('node_modules')) {
    return module._compile(fs.readFileSync(filename, 'utf8'), filename);
  }
  const content = fs.readFileSync(filename, 'utf8');
  const transformed = babel.transformSync(content, {
    filename,
    plugins: [jsxPlugin, cjsPlugin],
  });
  return module._compile(transformed.code, filename);
};

async function runTests() {
  console.log('=== STARTING MACRA APPLICATION FOUNDATION TEST SUITE ===\n');
  let passed = 0;
  let total = 0;

  function test(name, fn) {
    total++;
    try {
      fn();
      console.log(`  ✓ ${name}`);
      passed++;
    } catch (err) {
      console.error(`  ✗ ${name}`);
      console.error(err);
      process.exitCode = 1;
    }
  }

  async function testAsync(name, fn) {
    total++;
    try {
      await fn();
      console.log(`  ✓ ${name}`);
      passed++;
    } catch (err) {
      console.error(`  ✗ ${name}`);
      console.error(err);
      process.exitCode = 1;
    }
  }

  // 1. Environment Config
  test('Config: ENV returns expected defaults with Hyderabad as default city', () => {
    const ENV = require('./src/config/env').default;
    assert.strictEqual(typeof ENV.apiUrl, 'string');
    assert.strictEqual(ENV.currencySymbol, '₹');
    assert.strictEqual(ENV.defaultCity, 'Hyderabad');
    assert.strictEqual(typeof ENV.useMocks, 'boolean');
  });

  // 2. Billing & Pricing Abstraction
  test('Billing Config: Pricing, taxes and delivery fees are abstracted demo estimates', () => {
    const DEMO_BILLING_CONFIG = require('./src/config/billingConfig').default;
    assert.ok(DEMO_BILLING_CONFIG.demoGstRate !== undefined);
    assert.ok(DEMO_BILLING_CONFIG.demoDeliveryFee !== undefined);
    assert.ok(DEMO_BILLING_CONFIG.demoPackagingFee !== undefined);
    const bill = DEMO_BILLING_CONFIG.calculateDemoBill([{ price: 300, quantity: 1 }]);
    assert.strictEqual(bill.isDemoEstimate, true);
    assert.strictEqual(bill.subtotal, 300);
  });

  // 3. Design System / Theme
  test('Design System: Contemporary Premium palette tokens & backward-compatible aliases', () => {
    const { colors, typography, spacing, radius, shadows, motion } = require('./src/theme');
    // Approved contemporary brand palette tokens (Neon Pink, Snow, Pastel Petal)
    assert.strictEqual(colors.neonPink, '#FF2B85');
    assert.strictEqual(colors.snow, '#FFFBFC');
    assert.strictEqual(colors.pastelPetal, '#FFCAE4');
    assert.strictEqual(colors.forest, '#FF2B85');
    assert.strictEqual(colors.canvas, '#FFFBFC');
    assert.strictEqual(colors.softGreen, '#FFCAE4');
    assert.strictEqual(colors.white, '#FFFFFF');

    // Semantic tokens
    assert.strictEqual(colors.primary, '#FF2B85');
    assert.strictEqual(colors.background, '#FFFBFC');
    assert.strictEqual(colors.heading, '#000000');
    assert.strictEqual(colors.textPrimary, '#000000');
    assert.strictEqual(colors.buttonText, '#FFFFFF');

    // Backward-compatible aliases
    assert.ok(colors.forestGreen, 'Forest green alias must be preserved');
    assert.ok(colors.warmIvory, 'Warm ivory alias must be preserved');
    assert.ok(colors.sageGreen, 'Sage green alias must be preserved');
    assert.ok(colors.brandGreen, 'Brand green alias must be preserved');

    // Typography, Spacing, Radius, Shadows, Motion
    assert.ok(typography.sizes.hero >= 30);
    assert.ok(spacing.screenPadding === 16);
    assert.ok(radius.lg >= 16);
    assert.ok(shadows.card !== undefined);
    assert.ok(motion.durations.normal === 280);
    assert.ok(typeof motion.fadeIn === 'function');
  });

  // 4. Reusable Components Export
  test('Components: Common components (including AppLogo, Motion) are all cleanly exported', () => {
    const components = require('./src/components');
    assert.ok(components.PrimaryButton);
    assert.ok(components.SecondaryButton);
    assert.ok(components.ScreenContainer);
    assert.ok(components.AppText);
    assert.ok(components.AppInput);
    assert.ok(components.AppLogo);
    assert.ok(components.ProductCard);
    assert.ok(components.LoadingIndicator);
    assert.ok(components.EmptyState);
    assert.ok(components.FadeInView);
    assert.ok(components.AnimatedPressable);
    assert.ok(components.SkeletonLoader);
    assert.ok(components.StaggerItem);
    assert.ok(components.LottieBanner, 'LottieBanner must be exported from common components');
    assert.ok(components.LottieBannerCarousel, 'LottieBannerCarousel must be exported from common components');
  });

  test('Lottie Asset Integrity: 3-Banner Carousel animations exist and have valid 1024x1024 structure', () => {
    // Auto-sync dual-named asset pairs so replacing either the Figma or kebab file keeps both in sync
    const pairs = [
      ['macra-yourhealth-lottie.json', 'Macra · Your healthy start.json'],
      ['macra-perfectbowl-lottie.json', 'Macra Food · Your perfect bowl.json'],
      ['macra-eatbetter-lottie.json', 'Macra Food - Eat better, feel better.json'],
      ['macra-splash-lottie.json', 'Macra splash.json'],
    ];
    for (const [kebab, figma] of pairs) {
      const p1 = path.join(__dirname, 'assets', kebab);
      const p2 = path.join(__dirname, 'assets', figma);
      if (fs.existsSync(p1) && fs.existsSync(p2)) {
        const m1 = fs.statSync(p1).mtimeMs;
        const m2 = fs.statSync(p2).mtimeMs;
        if (m1 > m2 + 1000) fs.copyFileSync(p1, p2);
        else if (m2 > m1 + 1000) fs.copyFileSync(p2, p1);
      } else if (fs.existsSync(p2) && !fs.existsSync(p1)) {
        fs.copyFileSync(p2, p1);
      } else if (fs.existsSync(p1) && !fs.existsSync(p2)) {
        fs.copyFileSync(p1, p2);
      }
    }

    const banner1 = require('./assets/macra-yourhealth-lottie.json');
    assert.ok(banner1, 'Banner 1 JSON data must be loadable');
    assert.strictEqual(banner1.w, 1024);
    assert.strictEqual(banner1.h, 1024);
    assert.ok(banner1.layers && banner1.layers.length > 0);

    const banner2 = require('./assets/macra-perfectbowl-lottie.json');
    assert.ok(banner2, 'Banner 2 JSON data must be loadable');
    assert.strictEqual(banner2.w, 1024);
    assert.strictEqual(banner2.h, 1024);
    assert.ok(banner2.layers && banner2.layers.length > 0);

    const banner3 = require('./assets/macra-eatbetter-lottie.json');
    assert.ok(banner3, 'Banner 3 JSON data must be loadable');
    assert.strictEqual(banner3.w, 1024);
    assert.strictEqual(banner3.h, 1024);
    assert.ok(banner3.layers && banner3.layers.length > 0);

    // Verify dynamic theme extraction from Lottie JSON
    const { resolveLottieTheme } = require('./src/components/common/LottieBannerCarousel');
    assert.ok(typeof resolveLottieTheme === 'function', 'resolveLottieTheme must be a function');
    const t1 = resolveLottieTheme(banner1);
    const t2 = resolveLottieTheme(banner2);
    const t3 = resolveLottieTheme(banner3);
    assert.strictEqual(t1.isDark, false, 'Banner 1 with mint top glow should use black text');
    assert.strictEqual(t2.isDark, false, 'Banner 2 cream should use black text');
    assert.strictEqual(t3.isDark, true, 'Banner 3 midnight navy should use white text');
  });

  // 5. Repositories
  await testAsync('AuthRepository: Request OTP, Verify OTP, Register, Logout', async () => {
    const authRepo = require('./src/repositories/authRepository').default;
    const otpRes = await authRepo.requestOtp('9876543210');
    assert.strictEqual(otpRes.success, true);
    assert.strictEqual(otpRes.testOtp, '1234');

    const verifyRes = await authRepo.verifyOtp('9876543210', '1234');
    assert.strictEqual(verifyRes.success, true);
    assert.ok(verifyRes.customer.id);
    assert.strictEqual(verifyRes.customer.isVerified, true);
  });

  await testAsync('KitchenRepository: Automatic kitchen mock assignment for Hyderabad hubs', async () => {
    const kitchenRepo = require('./src/repositories/kitchenRepository').default;
    // Coordinates near Madhapur
    const resMadhapur = await kitchenRepo.resolveKitchenForCoordinates(17.4483, 78.3915);
    assert.strictEqual(resMadhapur.success, true);
    assert.ok(resMadhapur.kitchen.name.includes('Madhapur'));

    // Coordinates near Jubilee Hills
    const resJubilee = await kitchenRepo.resolveKitchenForCoordinates(17.4319, 78.4073);
    assert.strictEqual(resJubilee.success, true);
    assert.ok(resJubilee.kitchen.name.includes('Jubilee Hills'));
  });

  await testAsync('LocationRepository: Hyderabad sample locations and search', async () => {
    const locRepo = require('./src/repositories/locationRepository').default;
    const popular = await locRepo.getPopularLocations();
    assert.strictEqual(popular.success, true);
    assert.ok(popular.locations.length >= 3);
    assert.strictEqual(popular.locations[0].city, 'Hyderabad');

    const search = await locRepo.searchLocations('Madhapur');
    assert.strictEqual(search.success, true);
    assert.ok(search.locations.length >= 1);
  });

  await testAsync('CatalogueRepository: Fetch categories, products, with & without macro metrics', async () => {
    const catRepo = require('./src/repositories/catalogueRepository').default;
    const categories = await catRepo.getCategories();
    assert.ok(categories.categories.length > 0);

    const products = await catRepo.getProducts({ categoryId: 'cat_all' });
    assert.ok(products.products.length > 0);

    // Verify support for products without macro metrics
    const standardProduct = products.products.find((p) => p.hasNutritionalInfo === false);
    assert.ok(standardProduct, 'Catalogue should support products without mandatory macro metrics');
  });

  await testAsync('PaymentRepository: Online only; COD strictly disallowed', async () => {
    const paymentRepo = require('./src/repositories/paymentRepository').default;
    const intent = await paymentRepo.createPaymentIntent('order_test', 500);
    assert.strictEqual(intent.success, true);
    assert.strictEqual(intent.codAllowed, false, 'COD must not be allowed');

    const payment = await paymentRepo.processOnlinePayment({ method: 'UPI', amount: 500 });
    assert.strictEqual(payment.status, 'CAPTURED');
  });

  await testAsync('OrderRepository: Create and fetch order history for Hyderabad kitchen', async () => {
    const orderRepo = require('./src/repositories/orderRepository').default;
    const created = await orderRepo.createOrder({
      kitchenId: 'kitchen_hyd_01',
      kitchenName: 'Macra Kitchen #1 (Madhapur Hub)',
      items: [{ name: 'Test Meal', quantity: 2, price: 300 }],
      totalAmount: 600,
      deliveryAddress: 'Flat 402, Signature Towers, Madhapur, Hyderabad',
    });
    assert.strictEqual(created.success, true);
    assert.strictEqual(created.order.status, 'CONFIRMED');

    const history = await orderRepo.getOrderHistory();
    assert.ok(history.orders.length > 0);
  });

  // 6. Zustand Stores
  test('Zustand Stores: Cart store macro sums and demo billing calculations', () => {
    const useCartStore = require('./src/store/useCartStore').default;
    useCartStore.getState().clearCart();

    const sampleProduct1 = {
      id: 'p1',
      name: 'High Protein Chicken Bowl',
      price: 400,
      calories: 500,
      protein: 45,
      carbs: 40,
      fats: 15,
      hasNutritionalInfo: true,
    };

    const sampleProduct2 = {
      id: 'p2',
      name: 'Fresh Mint Cooler (No Macro Data)',
      price: 150,
      calories: null,
      protein: null,
      carbs: null,
      fats: null,
      hasNutritionalInfo: false,
    };

    useCartStore.getState().addItem(sampleProduct1, 1);
    useCartStore.getState().addItem(sampleProduct2, 1);

    assert.strictEqual(useCartStore.getState().getItemCount(), 2);
    assert.strictEqual(useCartStore.getState().getSubtotal(), 400 + 150); // 550

    const macros = useCartStore.getState().getNutritionalSummary();
    assert.strictEqual(macros.hasData, true);
    assert.strictEqual(macros.calories, 500);
    assert.strictEqual(macros.protein, 45);

    // Over 499 => delivery fee is 0
    assert.strictEqual(useCartStore.getState().getDeliveryFee(), 0);
    // Taxes = 5% demo estimate on 550 = 28
    assert.strictEqual(useCartStore.getState().getTaxes(), 28);
    // Packaging fee = 20
    assert.strictEqual(useCartStore.getState().getPackagingFee(), 20);
    // Grand total = 550 + 0 + 28 + 20 = 598
    assert.strictEqual(useCartStore.getState().getGrandTotal(), 598);

    useCartStore.getState().clearCart();
    assert.strictEqual(useCartStore.getState().getItemCount(), 0);
  });

  test('Zustand Stores: Customer store manages customer identity and Hyderabad kitchen', () => {
    const useCustomerStore = require('./src/store/useCustomerStore').default;
    useCustomerStore.getState().logout();
    assert.strictEqual(useCustomerStore.getState().isAuthenticated, false);

    useCustomerStore.getState().setCustomer({ id: 'c1', name: 'John Doe', phone: '9876543210' }, 'token_123');
    assert.strictEqual(useCustomerStore.getState().isAuthenticated, true);
    assert.strictEqual(useCustomerStore.getState().customer.name, 'John Doe');
    assert.strictEqual(useCustomerStore.getState().selectedLocation.city, 'Hyderabad');
    assert.ok(useCustomerStore.getState().assignedKitchen.name.includes('Madhapur'));

    // Global VEG Toggle Switch Verification
    useCustomerStore.getState().setIsVegOnly(false);
    assert.strictEqual(useCustomerStore.getState().isVegOnly, false);
    useCustomerStore.getState().toggleVegOnly();
    assert.strictEqual(useCustomerStore.getState().isVegOnly, true);
    useCustomerStore.getState().toggleVegOnly();
    assert.strictEqual(useCustomerStore.getState().isVegOnly, false);
    useCustomerStore.getState().setIsVegOnly(true);
    assert.strictEqual(useCustomerStore.getState().isVegOnly, true);
    useCustomerStore.getState().setIsVegOnly(false);
  });

  // 7. Screen Rendering Verification
  test('Expo Router Navigation Skeleton: All screen components render without throwing', () => {
    const routes = [
      'src/app/_layout.js',
      'src/app/index.js',
      'src/app/welcome.js',
      'src/app/login.js',
      'src/app/register.js',
      'src/app/otp.js',
      'src/app/location.js',
      'src/app/location-pin.js',
      'src/app/location-complete.js',
      'src/app/location-checking.js',
      'src/app/location-success.js',
      'src/app/location-unavailable.js',
      'src/app/location-request.js',
      'src/app/location-request-success.js',
      'src/app/home.js',
      'src/app/search.js',
      'src/app/categories.js',
      'src/app/catalogue.js',
      'src/app/product-details.js',
      'src/app/product-customization.js',
      'src/app/favourites.js',
      'src/app/cart.js',
      'src/app/cart-edit-item.js',
      'src/app/coupon.js',
      'src/app/checkout-address.js',
      'src/app/checkout.js',
      'src/app/payment-select.js',
      'src/app/payment-processing.js',
      'src/app/payment-pending.js',
      'src/app/payment-success.js',
      'src/app/payment-failed.js',
      'src/app/orders.js',
      'src/app/order-details.js',
      'src/app/order-tracking.js',
      'src/app/order-confirmation.js',
      'src/app/profile.js',
    ];

    routes.forEach((route) => {
      assert.ok(fs.existsSync(route), `Route file ${route} must exist`);
      const mod = require('./' + route);
      assert.ok(mod.default, `Route ${route} must have a default export`);
      assert.strictEqual(typeof mod.default, 'function', `Route ${route} must export a function component`);
    });
  });

  // 8. Phase 4: Location Selection & Kitchen Assignment Full Test Suite
  await testAsync('Phase 4 Location: GPS Permissions & Detection (Granted and Denied)', async () => {
    const locRepo = require('./src/repositories/locationRepository').default;
    
    // Test permission granted
    const permGranted = await locRepo.requestLocationPermission(false);
    assert.strictEqual(permGranted.granted, true);
    assert.strictEqual(permGranted.status, 'granted');

    const gpsRes = await locRepo.detectCurrentLocation(true);
    assert.strictEqual(gpsRes.success, true);
    assert.strictEqual(gpsRes.location.city, 'Hyderabad');
    assert.ok(gpsRes.location.latitude > 0);

    // Test permission denied
    const permDenied = await locRepo.requestLocationPermission(true);
    assert.strictEqual(permDenied.granted, false);
    assert.strictEqual(permDenied.status, 'denied');

    const gpsDeniedRes = await locRepo.detectCurrentLocation(false);
    assert.strictEqual(gpsDeniedRes.success, false);
    assert.strictEqual(gpsDeniedRes.error, 'PERMISSION_DENIED');
  });

  await testAsync('Phase 4 Location: Reverse Geocoding & Address Validation', async () => {
    const locRepo = require('./src/repositories/locationRepository').default;

    // Reverse geocode
    const geocodeRes = await locRepo.reverseGeocodePin(17.4483, 78.3915);
    assert.strictEqual(geocodeRes.success, true);
    assert.strictEqual(geocodeRes.address.city, 'Hyderabad');
    assert.ok(geocodeRes.address.area);

    // Address validation - Invalid case
    const invalidValidation = locRepo.validateAddress({
      houseNumber: '',
      buildingName: '',
      area: 'Madhapur',
    });
    assert.strictEqual(invalidValidation.isValid, false);
    assert.ok(invalidValidation.errors.houseNumber);
    assert.ok(invalidValidation.errors.buildingName);

    // Address validation - Valid case
    const validValidation = locRepo.validateAddress({
      houseNumber: 'Flat 402',
      buildingName: 'Signature Towers',
      area: 'Madhapur',
    });
    assert.strictEqual(validValidation.isValid, true);
    assert.strictEqual(Object.keys(validValidation.errors).length, 0);
  });

  await testAsync('Phase 4 Serviceability: Three distinct scenarios (Assigned, Peak Load, Uncovered)', async () => {
    const kitchenRepo = require('./src/repositories/kitchenRepository').default;

    // Scenario 1: Out of Coverage (Shamshabad)
    const scenario1 = await kitchenRepo.evaluateKitchenServiceability({
      id: 'loc_hyd_uncovered',
      area: 'Shamshabad',
      latitude: 17.2403,
      longitude: 78.4294,
    });
    assert.strictEqual(scenario1.isServiceable, false);
    assert.strictEqual(scenario1.status, 'OUT_OF_COVERAGE');
    assert.strictEqual(scenario1.kitchen, null);

    // Scenario 2: Temporarily Unavailable / Peak cooking capacity (Begumpet)
    const scenario2 = await kitchenRepo.evaluateKitchenServiceability({
      id: 'loc_hyd_busy',
      area: 'Begumpet',
      isKitchenBusy: true,
      latitude: 17.4239,
      longitude: 78.4738,
    });
    assert.strictEqual(scenario2.isServiceable, false);
    assert.strictEqual(scenario2.status, 'TEMPORARILY_UNAVAILABLE');
    assert.strictEqual(scenario2.kitchen, null);

    // Scenario 3: Serviceable & Optimal Kitchen Allocated (Madhapur)
    const scenario3 = await kitchenRepo.evaluateKitchenServiceability({
      id: 'loc_hyd_1',
      area: 'Madhapur',
      latitude: 17.4483,
      longitude: 78.3915,
    });
    assert.strictEqual(scenario3.isServiceable, true);
    assert.strictEqual(scenario3.status, 'ASSIGNED');
    assert.ok(scenario3.kitchen);
    assert.ok(scenario3.kitchen.name.includes('Madhapur'));
    assert.ok(scenario3.estimatedDeliveryMinutes > 0);
  });

  await testAsync('Phase 4 Location: Store Expansion Request Submission', async () => {
    const locRepo = require('./src/repositories/locationRepository').default;
    const reqRes = await locRepo.submitStoreRequest({
      name: 'Priya Sharma',
      phone: '9123456780',
      email: 'priya@example.com',
      area: 'Kompally',
      city: 'Hyderabad',
      dietaryInterests: ['High Protein Bowls', 'Keto & Low Carb'],
    });

    assert.strictEqual(reqRes.success, true);
    assert.strictEqual(reqRes.request.phone, '9123456780');
    assert.strictEqual(reqRes.request.area, 'Kompally');
    assert.strictEqual(reqRes.request.status, 'LOGGED');
  });

  test('Phase 4 Protection: Cart & Kitchen Mismatch Detection', () => {
    const useCartStore = require('./src/store/useCartStore').default;
    useCartStore.getState().clearCart();

    // With empty cart, mismatch should never block
    assert.strictEqual(useCartStore.getState().checkKitchenMismatch('kitchen_hyd_02'), false);

    // Add item originating from kitchen_hyd_01
    useCartStore.getState().addItem(
      { id: 'p1', name: 'Macro Bowl', price: 350 },
      1,
      'kitchen_hyd_01'
    );

    // Checking against same kitchen => NO mismatch
    assert.strictEqual(useCartStore.getState().checkKitchenMismatch('kitchen_hyd_01'), false);

    // Checking against a different kitchen (e.g. Jubilee Hills or Gachibowli) => MISMATCH DETECTED
    assert.strictEqual(useCartStore.getState().checkKitchenMismatch('kitchen_hyd_02'), true);
    assert.strictEqual(useCartStore.getState().checkKitchenMismatch('kitchen_hyd_03'), true);

    // Clean up
    useCartStore.getState().clearCart();
  });

  test('Phase 4 Screens: All 8 Location & Kitchen Assignment screens exist and export correctly', () => {
    const phase4Screens = [
      'src/app/location.js',
      'src/app/location-pin.js',
      'src/app/location-complete.js',
      'src/app/location-checking.js',
      'src/app/location-success.js',
      'src/app/location-unavailable.js',
      'src/app/location-request.js',
      'src/app/location-request-success.js',
    ];

    phase4Screens.forEach((screen) => {
      assert.ok(fs.existsSync(screen), `Screen ${screen} must exist`);
      const mod = require('./' + screen);
      assert.strictEqual(typeof mod.default, 'function', `Screen ${screen} must export a functional component`);
    });
  });

  // 9. Feature folders check
  test('Feature-based Folder Architecture: All 11 feature folders exist and export correctly', () => {
    const features = [
      'auth',
      'location',
      'kitchen-assignment',
      'home',
      'catalogue',
      'search',
      'cart',
      'checkout',
      'payments',
      'orders',
      'profile',
    ];

    features.forEach((feature) => {
      const p = `./src/features/${feature}/index.js`;
      assert.ok(fs.existsSync(p), `Feature index ${p} must exist`);
      const mod = require(p);
      assert.ok(mod !== undefined, `Feature ${feature} should export properly`);
    });
  });

  // 9. Phase 3: Authentication & Onboarding Assets & Flow Validation
  test('Phase 3 Auth UI: Assets and Authentication flow prerequisites are present', () => {
    assert.ok(fs.existsSync('./assets/icon.png'), 'Brand logo asset must exist');
    assert.ok(fs.existsSync('./assets/food-hero.jpg'), 'Food hero image asset must exist');

    const authScreens = [
      'src/app/index.js',
      'src/app/welcome.js',
      'src/app/login.js',
      'src/app/register.js',
      'src/app/otp.js',
    ];
    authScreens.forEach((screen) => {
      assert.ok(fs.existsSync(screen), `Auth screen ${screen} must exist`);
      const mod = require('./' + screen);
      assert.strictEqual(typeof mod.default, 'function', `Screen ${screen} must be a valid functional component`);
    });
  });

  // 10. Phase 5: Home, Food Catalogue & Product Discovery Test Suite
  await testAsync('Phase 5 Catalogue: Category Retrieval with Dynamic Counts', async () => {
    const catRepo = require('./src/repositories/catalogueRepository').default;
    const res = await catRepo.getCategories();
    assert.strictEqual(res.success, true);
    assert.ok(res.categories.length >= 6);

    const allCat = res.categories.find((c) => c.id === 'cat_all');
    assert.ok(allCat.itemCount >= 10);
  });

  await testAsync('Phase 5 Catalogue: Search & Dietary Filtering', async () => {
    const catRepo = require('./src/repositories/catalogueRepository').default;

    // Search by ingredient
    const salmonRes = await catRepo.getProducts({ query: 'salmon' });
    assert.strictEqual(salmonRes.success, true);
    assert.ok(salmonRes.products.length >= 1);
    assert.ok(salmonRes.products[0].name.toLowerCase().includes('salmon'));

    // Filter Veg Only
    const vegRes = await catRepo.getProducts({ isVeg: true });
    assert.strictEqual(vegRes.success, true);
    assert.ok(vegRes.products.every((p) => p.isVeg === true));

    // Filter Non-Veg Only
    const nonVegRes = await catRepo.getProducts({ isVeg: false });
    assert.strictEqual(nonVegRes.success, true);
    assert.ok(nonVegRes.products.every((p) => p.isVeg === false));
  });

  await testAsync('Phase 5 Catalogue: Sorting and Pagination / Lazy Loading', async () => {
    const catRepo = require('./src/repositories/catalogueRepository').default;

    // Sort price low to high
    const sortedPrice = await catRepo.getProducts({ sortBy: 'price_asc' });
    assert.strictEqual(sortedPrice.success, true);
    for (let i = 0; i < sortedPrice.products.length - 1; i++) {
      assert.ok(sortedPrice.products[i].price <= sortedPrice.products[i + 1].price);
    }

    // Pagination
    const page1 = await catRepo.getProducts({ page: 1, limit: 3 });
    assert.strictEqual(page1.products.length, 3);
    assert.strictEqual(page1.hasMore, true);
  });

  await testAsync('Phase 5 Catalogue: Kitchen-Specific Menu Consistency', async () => {
    const catRepo = require('./src/repositories/catalogueRepository').default;

    // Menu for Kitchen 1 (Madhapur)
    const k1Menu = await catRepo.getProducts({ kitchenId: 'kitchen_hyd_01' });
    assert.strictEqual(k1Menu.success, true);
    assert.ok(k1Menu.products.length >= 9);

    // Breadsticks is only at kitchen_hyd_01
    const breadstickK1 = k1Menu.products.find((p) => p.id === 'prod_10');
    assert.ok(breadstickK1, 'Breadsticks must be in Kitchen 1 menu');

    // Breadsticks should NOT be in Kitchen 3 menu
    const k3Menu = await catRepo.getProducts({ kitchenId: 'kitchen_hyd_03' });
    const breadstickK3 = k3Menu.products.find((p) => p.id === 'prod_10');
    assert.strictEqual(breadstickK3, undefined, 'Kitchen-exclusive items must not leak into other kitchens');
  });

  await testAsync('Phase 5 Customization: Product Details & Customization Options', async () => {
    const catRepo = require('./src/repositories/catalogueRepository').default;
    const res = await catRepo.getProductById('prod_1');
    assert.strictEqual(res.success, true);
    assert.strictEqual(res.product.isCustomizable, true);
    assert.ok(res.product.customizationGroups.length >= 3);

    const baseGroup = res.product.customizationGroups.find((g) => g.id === 'grp_base');
    assert.strictEqual(baseGroup.type, 'single');
    assert.strictEqual(baseGroup.required, true);

    const proteinGroup = res.product.customizationGroups.find((g) => g.id === 'grp_extra_protein');
    assert.strictEqual(proteinGroup.type, 'multiple');
    assert.strictEqual(proteinGroup.maxSelections, 2);
  });

  test('Phase 5 Cart & Customizations: Customized Item Pricing & Cart Calculation', () => {
    const useCartStore = require('./src/store/useCartStore').default;
    useCartStore.getState().clearCart();

    const bowlProduct = {
      id: 'prod_1',
      name: 'Grilled Herb Chicken & Quinoa Bowl',
      price: 389,
    };

    const chosenCustomizations = [
      { id: 'opt_quinoa', name: 'Tricolor Quinoa', price: 0 },
      { id: 'opt_extra_chicken', name: 'Double Herb Grilled Chicken', price: 90 },
      { id: 'opt_chimichurri', name: 'Argentinian Fresh Chimichurri', price: 25 },
    ];

    // Customized unit price: 389 + 0 + 90 + 25 = 504
    const customizedUnitPrice = 504;

    useCartStore.getState().addItem(
      bowlProduct,
      2, // quantity 2
      'kitchen_hyd_01',
      chosenCustomizations,
      customizedUnitPrice
    );

    assert.strictEqual(useCartStore.getState().getItemCount(), 2);
    // Subtotal = 504 * 2 = 1008
    assert.strictEqual(useCartStore.getState().getSubtotal(), 1008);

    // Clean up
    useCartStore.getState().clearCart();
    assert.strictEqual(useCartStore.getState().getItemCount(), 0);
  });

  await testAsync('Phase 5 Favourites: Toggle & Fetch Customer Favourites', async () => {
    const useCustomerStore = require('./src/store/useCustomerStore').default;
    const catRepo = require('./src/repositories/catalogueRepository').default;

    // Toggle favourite
    useCustomerStore.getState().toggleFavourite('prod_5');
    assert.ok(useCustomerStore.getState().favouriteIds.includes('prod_5'));

    // Fetch favourites
    const favRes = await catRepo.getFavourites(useCustomerStore.getState().favouriteIds);
    assert.strictEqual(favRes.success, true);
    assert.ok(favRes.products.some((p) => p.id === 'prod_5'));

    // Untoggle
    useCustomerStore.getState().toggleFavourite('prod_5');
    assert.strictEqual(useCustomerStore.getState().favouriteIds.includes('prod_5'), false);
  });

  test('Phase 5 Screens: All 7 Home, Catalogue & Discovery screens exist and export correctly', () => {
    const phase5Screens = [
      'src/app/home.js',
      'src/app/search.js',
      'src/app/categories.js',
      'src/app/catalogue.js',
      'src/app/product-details.js',
      'src/app/product-customization.js',
      'src/app/favourites.js',
    ];

    phase5Screens.forEach((screen) => {
      assert.ok(fs.existsSync(screen), `Screen ${screen} must exist`);
      const mod = require('./' + screen);
      assert.strictEqual(typeof mod.default, 'function', `Screen ${screen} must export a functional component`);
    });
  });

  // 11. Phase 6: Cart, Checkout & Online Payment Flow Test Suite
  await testAsync('Phase 6 Coupon: Validation rules (valid, invalid, expired, min-order, max-discount, removal)', async () => {
    const couponRepo = require('./src/repositories/couponRepository').default;
    const useCartStore = require('./src/store/useCartStore').default;

    // 1. Valid coupon: MACRA100 (min order 499)
    const validRes = await couponRepo.validateCoupon('MACRA100', 600);
    assert.strictEqual(validRes.isValid, true);
    assert.strictEqual(validRes.coupon.computedDiscount, 100);

    // 2. Below min-order requirement: MACRA100 with subtotal 300
    const belowMinRes = await couponRepo.validateCoupon('MACRA100', 300);
    assert.strictEqual(belowMinRes.isValid, false);
    assert.ok(belowMinRes.error.includes('at least ₹499'));

    // 3. Expired coupon: EXPIRED50
    const expiredRes = await couponRepo.validateCoupon('EXPIRED50', 500);
    assert.strictEqual(expiredRes.isValid, false);
    assert.ok(expiredRes.error.includes('expired'));

    // 4. Invalid non-existent coupon
    const invalidRes = await couponRepo.validateCoupon('FAKECODE99', 500);
    assert.strictEqual(invalidRes.isValid, false);
    assert.ok(invalidRes.error.includes('invalid or does not exist'));

    // 5. Percentage coupon with max-discount cap: CLEAN20 (20% max ₹150)
    // 20% of 1000 = 200 => capped at 150
    const capRes = await couponRepo.validateCoupon('CLEAN20', 1000);
    assert.strictEqual(capRes.isValid, true);
    assert.strictEqual(capRes.coupon.computedDiscount, 150);

    // 6. Application and removal in Cart Store
    useCartStore.getState().applyCoupon(validRes.coupon);
    assert.strictEqual(useCartStore.getState().appliedCoupon?.code, 'MACRA100');
    useCartStore.getState().removeCoupon();
    assert.strictEqual(useCartStore.getState().appliedCoupon, null);
  });

  test('Phase 6 Cart: Editing customizations, quantity changes, and subtotal calculation', () => {
    const useCartStore = require('./src/store/useCartStore').default;
    useCartStore.getState().clearCart();

    const sampleBowl = {
      id: 'prod_1',
      name: 'Grilled Herb Chicken & Quinoa Bowl',
      price: 389,
    };

    // Add item with initial customization (unit price: 389 + 0 = 389)
    useCartStore.getState().addItem(
      sampleBowl,
      1,
      'kitchen_hyd_01',
      [{ id: 'opt_quinoa', name: 'Tricolor Quinoa', price: 0 }],
      389
    );

    const initialItem = useCartStore.getState().items[0];
    assert.strictEqual(initialItem.unitPrice, 389);
    assert.strictEqual(useCartStore.getState().getSubtotal(), 389);

    // Edit customizations: upgrade to extra chicken (+90) => unit price: 479
    useCartStore.getState().updateItemCustomizations(
      initialItem.cartItemId,
      [
        { id: 'opt_quinoa', name: 'Tricolor Quinoa', price: 0 },
        { id: 'opt_extra_chicken', name: 'Double Herb Grilled Chicken', price: 90 },
      ],
      479
    );

    assert.strictEqual(useCartStore.getState().items[0].unitPrice, 479);
    assert.strictEqual(useCartStore.getState().getSubtotal(), 479);

    // Increment quantity to 3 => subtotal: 479 * 3 = 1437
    useCartStore.getState().incrementItem(useCartStore.getState().items[0].cartItemId);
    useCartStore.getState().incrementItem(useCartStore.getState().items[0].cartItemId);
    assert.strictEqual(useCartStore.getState().getItemCount(), 3);
    assert.strictEqual(useCartStore.getState().getSubtotal(), 1437);

    // Decrement quantity to 2
    useCartStore.getState().decrementItem(useCartStore.getState().items[0].cartItemId);
    assert.strictEqual(useCartStore.getState().getItemCount(), 2);
    assert.strictEqual(useCartStore.getState().getSubtotal(), 958);

    useCartStore.getState().clearCart();
    assert.strictEqual(useCartStore.getState().getItemCount(), 0);
  });

  test('Phase 6 Billing: Dynamic discount calculation and grand total', () => {
    const useCartStore = require('./src/store/useCartStore').default;
    useCartStore.getState().clearCart();

    useCartStore.getState().addItem(
      { id: 'prod_5', name: 'Salmon Fillet', price: 549 },
      1,
      'kitchen_hyd_01',
      [],
      549
    );

    // Subtotal: 549
    assert.strictEqual(useCartStore.getState().getSubtotal(), 549);

    // Apply ₹100 discount coupon
    useCartStore.getState().applyCoupon({
      code: 'MACRA100',
      discountType: 'FLAT',
      discountValue: 100,
      minOrderAmount: 499,
    });

    assert.strictEqual(useCartStore.getState().getDiscountAmount(), 100);

    // Subtotal = 549
    // Discount = 100 => Discounted subtotal = 449
    // Delivery fee = 0 (subtotal 549 >= free delivery threshold 499)
    assert.strictEqual(useCartStore.getState().getDeliveryFee(), 0);
    // Packaging fee = 20
    assert.strictEqual(useCartStore.getState().getPackagingFee(), 20);
    // Taxes = 5% of 449 = 22
    assert.strictEqual(useCartStore.getState().getTaxes(), 22);
    // Grand Total = 449 + 0 + 20 + 22 = 491
    assert.strictEqual(useCartStore.getState().getGrandTotal(), 491);

    useCartStore.getState().clearCart();
  });

  await testAsync('Phase 6 Payment: Online-only simulation (Success, Failure, Pending) & COD disallowed', async () => {
    const paymentRepo = require('./src/repositories/paymentRepository').default;

    // Intent check: COD strictly unsupported
    const intent = await paymentRepo.createPaymentIntent('order_test', 500);
    assert.strictEqual(intent.codAllowed, false, 'COD must never be permitted');

    // 1. Success Simulation
    const successRes = await paymentRepo.processOnlinePayment({
      method: 'UPI',
      amount: 500,
      simulationMode: 'SUCCESS',
    });
    assert.strictEqual(successRes.success, true);
    assert.strictEqual(successRes.status, 'CAPTURED');
    assert.ok(successRes.transactionId);

    // 2. Failure Simulation
    const failureRes = await paymentRepo.processOnlinePayment({
      method: 'CARDS',
      amount: 500,
      simulationMode: 'FAILURE',
    });
    assert.strictEqual(failureRes.success, false);
    assert.strictEqual(failureRes.status, 'FAILED');
    assert.ok(failureRes.error);

    // 3. Pending Simulation
    const pendingRes = await paymentRepo.processOnlinePayment({
      method: 'NET_BANKING',
      amount: 500,
      simulationMode: 'PENDING',
    });
    assert.strictEqual(pendingRes.success, false);
    assert.strictEqual(pendingRes.status, 'PENDING');

    // Check pending status resolution
    const statusCheck = await paymentRepo.checkPaymentStatus(pendingRes.transactionId);
    assert.strictEqual(statusCheck.status, 'CAPTURED');
  });

  await testAsync('Phase 6 Order: Creation with snapshots and duplicate submission prevention', async () => {
    const orderRepo = require('./src/repositories/orderRepository').default;

    const testTxnId = 'txn_unique_' + Date.now();
    const orderPayload = {
      transactionId: testTxnId,
      kitchenId: 'kitchen_hyd_01',
      kitchenName: 'Macra Kitchen #1 (Madhapur Hub)',
      items: [
        {
          name: 'Grilled Herb Chicken & Quinoa Bowl',
          quantity: 2,
          unitPrice: 479,
          customizations: [{ name: 'Double Herb Chicken' }],
        },
      ],
      totalAmount: 958,
      paymentMethod: 'UPI',
      deliveryAddress: 'Flat 402, Signature Towers, Madhapur, Hyderabad',
    };

    // First submission: should succeed and create new order
    const firstOrder = await orderRepo.createOrder(orderPayload);
    assert.strictEqual(firstOrder.success, true);
    assert.strictEqual(firstOrder.isDuplicateSubmission, false);
    assert.strictEqual(firstOrder.order.paymentStatus, 'CAPTURED');
    assert.strictEqual(firstOrder.order.items[0].customizations.length, 1);

    // Duplicate submission with same transactionId: must NOT create new order
    const duplicateOrder = await orderRepo.createOrder(orderPayload);
    assert.strictEqual(duplicateOrder.success, true);
    assert.strictEqual(duplicateOrder.isDuplicateSubmission, true);
    assert.strictEqual(duplicateOrder.order.id, firstOrder.order.id);
  });

  test('Phase 6 Screens: All 10 Cart, Checkout & Payment screens exist and export correctly', () => {
    const phase6Screens = [
      'src/app/cart.js',
      'src/app/cart-edit-item.js',
      'src/app/coupon.js',
      'src/app/checkout-address.js',
      'src/app/checkout.js',
      'src/app/payment-select.js',
      'src/app/payment-processing.js',
      'src/app/payment-pending.js',
      'src/app/payment-success.js',
      'src/app/payment-failed.js',
    ];

    phase6Screens.forEach((screen) => {
      assert.ok(fs.existsSync(screen), `Screen ${screen} must exist`);
      const mod = require('./' + screen);
      assert.strictEqual(typeof mod.default, 'function', `Screen ${screen} must export a functional component`);
    });
  });

  // --- PHASE 8 TEST SUITES ---
  test('Phase 8 Profile: Loading, editing and validation', async () => {
    const profileRepo = require('./src/repositories/profileRepository').default;
    profileRepo._reset();

    const initial = await profileRepo.getProfile();
    assert.strictEqual(initial.name, 'Arjun Reddy');
    assert.ok(initial.phone.includes('98765'));

    // Validation: Name too short (< 2 chars)
    const shortNameRes = await profileRepo.updateProfile({ name: 'A' });
    assert.strictEqual(shortNameRes.success, false);
    assert.ok(shortNameRes.error.includes('at least 2 characters'));

    // Validation: Invalid email
    const badEmailRes = await profileRepo.updateProfile({ name: 'Arjun R', email: 'invalid-email' });
    assert.strictEqual(badEmailRes.success, false);
    assert.ok(badEmailRes.error.includes('valid email'));

    // Valid update (phone must remain immutable)
    const validRes = await profileRepo.updateProfile({
      name: 'Arjun Varma',
      email: 'arjun.varma@example.com',
      dietaryPreference: 'Low Carb & Keto',
      phone: '+91 00000 00000', // Should be discarded
    });
    assert.strictEqual(validRes.success, true);
    assert.strictEqual(validRes.profile.name, 'Arjun Varma');
    assert.strictEqual(validRes.profile.email, 'arjun.varma@example.com');
    assert.strictEqual(validRes.profile.dietaryPreference, 'Low Carb & Keto');
    assert.strictEqual(validRes.profile.phone, initial.phone); // Phone protected
  });

  test('Phase 8 Addresses: Creation, editing, default selection and deletion', async () => {
    const addressRepo = require('./src/repositories/addressRepository').default;
    addressRepo._reset();

    const initialAddresses = await addressRepo.getAddresses();
    assert.ok(initialAddresses.length >= 2, 'Initial addresses should exist');

    // Validation: missing required houseNumber
    const badAdd = await addressRepo.addAddress({
      label: 'Home',
      houseNumber: '',
      buildingName: 'Test Tower',
      area: 'Madhapur',
      pincode: '500081',
    });
    assert.strictEqual(badAdd.success, false);

    // Validation: invalid pincode
    const badPincode = await addressRepo.addAddress({
      label: 'Home',
      houseNumber: '101',
      buildingName: 'Test Tower',
      area: 'Madhapur',
      pincode: '5000',
    });
    assert.strictEqual(badPincode.success, false);

    // Add valid address in Gachibowli
    const addRes = await addressRepo.addAddress({
      label: 'Work',
      houseNumber: 'Level 4, WaveRock',
      buildingName: 'TSIIC IT Park',
      area: 'Gachibowli',
      pincode: '500032',
      latitude: 17.4401,
      longitude: 78.3489,
      isDefault: true,
    });
    assert.strictEqual(addRes.success, true);
    assert.ok(addRes.address.id.startsWith('addr_'));
    assert.strictEqual(addRes.address.isDefault, true);

    // Edit the created address
    const editRes = await addressRepo.updateAddress(addRes.address.id, {
      houseNumber: 'Level 5, WaveRock',
      buildingName: 'TSIIC IT Park',
      area: 'Gachibowli',
      pincode: '500032',
      deliveryInstructions: 'Call upon arrival at tower gate',
    });
    assert.strictEqual(editRes.success, true);
    assert.strictEqual(editRes.address.houseNumber, 'Level 5, WaveRock');
    assert.strictEqual(editRes.address.deliveryInstructions, 'Call upon arrival at tower gate');

    // Set an existing address as default
    const firstAddr = initialAddresses[0];
    const defRes = await addressRepo.setDefaultAddress(firstAddr.id);
    assert.strictEqual(defRes.success, true);

    // Delete address
    const delRes = await addressRepo.deleteAddress(addRes.address.id);
    assert.strictEqual(delRes.success, true);
  });

  test('Phase 8 Address & Kitchen Revalidation: Cart mismatch detection', async () => {
    const kitchenRepo = require('./src/repositories/kitchenRepository').default;

    // Address in Madhapur -> Kitchen 1 (Madhapur Hub)
    const madhapurAssignment = await kitchenRepo.assignKitchen({ latitude: 17.4483, longitude: 78.3915 });
    assert.strictEqual(madhapurAssignment.assignedKitchen.id, 'kitchen_hyd_01');

    // Address in Jubilee Hills -> Kitchen 2 (Jubilee Hills Hub)
    const jubileeAssignment = await kitchenRepo.assignKitchen({ latitude: 17.4319, longitude: 78.4073 });
    assert.strictEqual(jubileeAssignment.assignedKitchen.id, 'kitchen_hyd_02');

    // Verify detection that switching between these two addresses triggers a kitchen change
    const isKitchenMismatch = madhapurAssignment.assignedKitchen.id !== jubileeAssignment.assignedKitchen.id;
    assert.strictEqual(isKitchenMismatch, true, 'Different hubs must be detected to protect cart integrity');
  });

  test('Phase 8 Notification Preferences: Read/write toggle preferences', async () => {
    const notifRepo = require('./src/repositories/notificationRepository').default;
    notifRepo._reset();

    const initialPrefs = await notifRepo.getPreferences();
    assert.strictEqual(typeof initialPrefs.orderUpdates, 'boolean');
    assert.strictEqual(typeof initialPrefs.offersAndPromotions, 'boolean');

    // Update preferences
    const updateRes = await notifRepo.updatePreferences({
      orderUpdates: true,
      offersAndPromotions: true,
      generalAnnouncements: false,
    });
    assert.strictEqual(updateRes.success, true);
    assert.strictEqual(updateRes.preferences.offersAndPromotions, true);
    assert.strictEqual(updateRes.preferences.generalAnnouncements, false);
  });

  test('Phase 8 Notifications Centre: Fetching, read/unread states and filtering', async () => {
    const notifRepo = require('./src/repositories/notificationRepository').default;
    notifRepo._reset();

    const allNotifs = await notifRepo.getNotifications('ALL');
    assert.ok(allNotifs.length >= 3);

    const initialUnread = await notifRepo.getUnreadCount();
    assert.ok(initialUnread > 0, 'Should have unread notifications initially');

    // Filter by orders
    const orderNotifs = await notifRepo.getNotifications('ORDERS');
    orderNotifs.forEach((n) => {
      assert.ok(['ORDER', 'DELIVERY', 'PAYMENT'].includes(n.type));
    });

    // Mark single notification as read
    const target = allNotifs.find((n) => !n.isRead);
    if (target) {
      await notifRepo.markAsRead(target.id);
      const afterSingleUnread = await notifRepo.getUnreadCount();
      assert.strictEqual(afterSingleUnread, initialUnread - 1);
    }

    // Mark all as read
    await notifRepo.markAllAsRead();
    const afterAllUnread = await notifRepo.getUnreadCount();
    assert.strictEqual(afterAllUnread, 0);
  });

  test('Phase 8 Support: FAQ retrieval and ticket submission with validation', async () => {
    const supportRepo = require('./src/repositories/supportRepository').default;
    supportRepo._reset();

    // FAQ retrieval
    const faqs = await supportRepo.getFaqs('ALL');
    assert.ok(faqs.length >= 5);
    const orderFaqs = await supportRepo.getFaqs('ORDERS');
    assert.ok(orderFaqs.length >= 1);
    assert.strictEqual(orderFaqs[0].category, 'ORDERS');

    // Ticket validation: short subject
    const badSubj = await supportRepo.submitTicket({
      category: 'General Inquiry',
      subject: 'Help',
      description: 'This is a description that is long enough.',
    });
    assert.strictEqual(badSubj.success, false);
    assert.ok(badSubj.error.includes('at least 5 characters'));

    // Ticket validation: short description
    const badDesc = await supportRepo.submitTicket({
      category: 'General Inquiry',
      subject: 'Issue with meal bowl',
      description: 'Too short',
    });
    assert.strictEqual(badDesc.success, false);
    assert.ok(badDesc.error.includes('at least 15 characters'));

    // Valid ticket submission
    const validTicket = await supportRepo.submitTicket({
      category: 'Order Delay / Issue',
      orderId: 'ORD_MACRA_8921',
      subject: 'Delay in dinner bowl delivery',
      description: 'My order from Madhapur hub is running 15 minutes past the estimated ETA.',
    });
    assert.strictEqual(validTicket.success, true);
    assert.ok(validTicket.ticket.id.startsWith('TKT-MCR-'));
    assert.strictEqual(validTicket.ticket.status, 'OPEN');

    const myTickets = await supportRepo.getMyTickets();
    assert.strictEqual(myTickets.length, 1);
    assert.strictEqual(myTickets[0].id, validTicket.ticket.id);
  });

  test('Phase 8 Auth & Session: Logout and authenticated route protection', () => {
    const useCustomerStore = require('./src/store/useCustomerStore').default;

    // Initially authenticated
    const state = useCustomerStore.getState();
    assert.strictEqual(state.isAuthenticated, true);
    assert.ok(state.customer !== null);

    // Perform logout
    state.logout();
    const loggedOutState = useCustomerStore.getState();
    assert.strictEqual(loggedOutState.isAuthenticated, false);
    assert.strictEqual(loggedOutState.customer, null);
    assert.strictEqual(loggedOutState.authToken, null);

    // Re-authenticate for next tests
    state.setCustomer({
      id: 'cust_hyd_001',
      name: 'Arjun Reddy',
      phone: '+91 98765 43210',
      email: 'arjun.reddy@example.com',
    }, 'mock_token');
    assert.strictEqual(useCustomerStore.getState().isAuthenticated, true);
  });

  test('Phase 8 Screens: All 11 Profile, Address, Notification & Support screens exist and export correctly', () => {
    const phase8Screens = [
      'src/app/profile.js',
      'src/app/profile-edit.js',
      'src/app/addresses.js',
      'src/app/address-edit.js',
      'src/app/notifications.js',
      'src/app/notification-preferences.js',
      'src/app/settings.js',
      'src/app/support.js',
      'src/app/support-ticket.js',
      'src/app/privacy.js',
      'src/app/terms.js',
    ];

    phase8Screens.forEach((screen) => {
      assert.ok(fs.existsSync(screen), `Screen ${screen} must exist`);
      const mod = require('./' + screen);
      assert.strictEqual(typeof mod.default, 'function', `Screen ${screen} must export a functional component`);
    });
  });

  // --- PHASE 9 AUDIT & STABILIZATION TEST SUITES ---
  test('Phase 9 Critical Journey F: Order lifecycle progression and exception states', async () => {
    const orderRepo = require('./src/repositories/orderRepository').default;
    orderRepo._reset();

    const orderPayload = {
      transactionId: 'txn_lifecycle_' + Date.now(),
      kitchenId: 'kitchen_hyd_01',
      kitchenName: 'Macra Kitchen #1 (Madhapur Hub)',
      items: [{ id: 'prod_1', name: 'Grilled Herb Chicken & Quinoa Bowl', quantity: 1, unitPrice: 389 }],
      totalAmount: 389,
      paymentMethod: 'UPI',
    };

    const created = await orderRepo.createOrder(orderPayload);
    assert.strictEqual(created.success, true);
    const orderId = created.order.id;
    assert.strictEqual(created.order.status, 'CONFIRMED');

    // Lifecycle step 1: Kitchen Accepted
    await orderRepo.updateOrderStatus(orderId, 'ACCEPTED');
    let fetched = await orderRepo.getOrderById(orderId);
    assert.strictEqual(fetched.order.status, 'ACCEPTED');

    // Lifecycle step 2: Cooking Fresh
    await orderRepo.updateOrderStatus(orderId, 'PREPARING');
    fetched = await orderRepo.getOrderById(orderId);
    assert.strictEqual(fetched.order.status, 'PREPARING');

    // Lifecycle step 3: Packed & Sealed
    await orderRepo.updateOrderStatus(orderId, 'READY_FOR_PICKUP');
    fetched = await orderRepo.getOrderById(orderId);
    assert.strictEqual(fetched.order.status, 'READY_FOR_PICKUP');

    // Lifecycle step 4: Out for Delivery
    await orderRepo.updateOrderStatus(orderId, 'OUT_FOR_DELIVERY');
    fetched = await orderRepo.getOrderById(orderId);
    assert.strictEqual(fetched.order.status, 'OUT_FOR_DELIVERY');

    // Lifecycle step 5: Delivered Fresh
    await orderRepo.updateOrderStatus(orderId, 'DELIVERED');
    fetched = await orderRepo.getOrderById(orderId);
    assert.strictEqual(fetched.order.status, 'DELIVERED');

    // Exception state testing: Kitchen peak load rejection
    const exceptionOrder = await orderRepo.createOrder({
      transactionId: 'txn_busy_' + Date.now(),
      kitchenId: 'kitchen_hyd_busy',
      kitchenName: 'Begumpet Hub',
      items: [{ id: 'prod_1', name: 'Meal', quantity: 1, unitPrice: 300 }],
      totalAmount: 300,
    });
    await orderRepo.updateOrderStatus(exceptionOrder.order.id, 'REJECTED_KITCHEN_BUSY');
    const busyFetched = await orderRepo.getOrderById(exceptionOrder.order.id);
    assert.strictEqual(busyFetched.order.status, 'REJECTED_KITCHEN_BUSY');
  });

  test('Phase 9 Critical Journey G: Reorder live price revalidation (Never reuse stale prices)', async () => {
    const orderRepo = require('./src/repositories/orderRepository').default;
    const catalogueRepo = require('./src/repositories/catalogueRepository').default;

    // Fetch live product from catalogue to verify current price
    const prodRes = await catalogueRepo.getProductById('prod_1');
    const livePrice = prodRes.product.price; // Current catalogue price (e.g. 389)

    // Create an old historical order with a different/stale price (e.g. ₹299 from 6 months ago)
    const oldOrder = await orderRepo.createOrder({
      transactionId: 'txn_old_' + Date.now(),
      kitchenId: 'kitchen_hyd_01',
      kitchenName: 'Madhapur Hub',
      items: [
        {
          id: 'prod_1',
          name: 'Grilled Herb Chicken & Quinoa Bowl',
          quantity: 2,
          unitPrice: 299, // Stale historical price
          customizations: [{ id: 'opt_extra_chicken', name: 'Double Herb Chicken', price: 90 }],
        },
      ],
      totalAmount: (299 + 90) * 2,
    });

    // Revalidate and prepare reorder
    const reorderRes = await orderRepo.revalidateAndPrepareReorder(oldOrder.order.id);
    assert.strictEqual(reorderRes.success, true);
    assert.strictEqual(reorderRes.revalidatedItems.length, 1);

    // CRITICAL ASSERTION: The unit price MUST equal current live price + customizations, NOT the old ₹299!
    const expectedCurrentUnitPrice = livePrice + 90;
    assert.strictEqual(reorderRes.revalidatedItems[0].unitPrice, expectedCurrentUnitPrice);
    assert.strictEqual(reorderRes.priceChangesDetected, true, 'Price change from ₹299 to live price must be flagged');
  });

  test('Phase 9 Backend Integration Readiness: All 12 API service stubs are correctly structured', () => {
    const api = require('./src/services/api');

    const expectedServices = [
      'apiClient',
      'authService',
      'locationService',
      'kitchenService',
      'catalogueService',
      'cartService',
      'orderService',
      'paymentService',
      'profileService',
      'addressService',
      'notificationService',
      'supportService',
    ];

    expectedServices.forEach((svc) => {
      assert.ok(api[svc] !== undefined, `API service ${svc} must be defined and exported`);
    });

    // Verify key contract methods
    assert.strictEqual(typeof api.authService.requestOtp, 'function');
    assert.strictEqual(typeof api.kitchenService.assignKitchenByCoordinates, 'function');
    assert.strictEqual(typeof api.catalogueService.fetchProducts, 'function');
    assert.strictEqual(typeof api.orderService.createOrder, 'function');
    assert.strictEqual(typeof api.profileService.updateProfile, 'function');
    assert.strictEqual(typeof api.addressService.fetchAddresses, 'function');
    assert.strictEqual(typeof api.notificationService.fetchNotifications, 'function');
    assert.strictEqual(typeof api.supportService.submitTicket, 'function');
  });

  test('Design System Integrity: ZERO emojis present in src codebase (100% vector icons)', () => {
    const EMOJI_REGEX = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F1E6}-\u{1F1FF}]/u;
    function scan(dir) {
      let issues = [];
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          issues = issues.concat(scan(fullPath));
        } else if (entry.isFile() && (fullPath.endsWith('.js') || fullPath.endsWith('.jsx'))) {
          const lines = fs.readFileSync(fullPath, 'utf8').split('\n');
          lines.forEach((line, idx) => {
            if (EMOJI_REGEX.test(line)) {
              issues.push(`${fullPath}:${idx + 1}`);
            }
          });
        }
      }
      return issues;
    }
    const found = scan(path.resolve(__dirname, 'src'));
    assert.strictEqual(found.length, 0, `Expected 0 emojis in src/ but found ${found.length}: ${found.join(', ')}`);
  });

  console.log(`\n=== SUMMARY: ${passed}/${total} TESTS PASSED ===\n`);
}

runTests().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
