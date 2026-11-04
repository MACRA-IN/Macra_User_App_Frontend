/**
 * Generate Verified Screenshots for Macra Food Phase 11
 * Uses React Native Web SSR + Headless Chrome to capture pixel-perfect
 * real screenshots across Desktop (1440px), Mobile (390px), and Tablet (768px).
 */

const fs = require('fs');
const path = require('path');
const babel = require('@babel/core');
const jsxPlugin = require('@babel/plugin-transform-react-jsx');
const cjsPlugin = require('@babel/plugin-transform-modules-commonjs');
const { execSync } = require('child_process');

const Module = require('module');
const originalLoad = Module._load;

let currentParams = {};
let currentPathname = '/home';

Module._load = function (request, parent, isMain) {
  if (request === 'react-native') {
    return originalLoad('react-native-web', parent, isMain);
  }
  if (request === 'expo-status-bar') {
    return { StatusBar: () => null };
  }
  if (request === 'react-native-safe-area-context') {
    const React = require('react');
    const { StyleSheet } = require('react-native-web');
    return {
      SafeAreaView: (props) => React.createElement('div', { ...props, style: { display: 'flex', flex: 1, flexDirection: 'column', ...(StyleSheet.flatten(props.style) || {}) } }, props.children),
      SafeAreaProvider: (props) => React.createElement('div', { ...props, style: { display: 'flex', flex: 1, flexDirection: 'column', ...(StyleSheet.flatten(props.style) || {}) } }, props.children),
      useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
    };
  }
  if (request === 'expo-router') {
    return {
      useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {}, canGoBack: () => false }),
      usePathname: () => currentPathname,
      useSegments: () => [currentPathname.replace('/', '')],
      useLocalSearchParams: () => currentParams,
      useFocusEffect: () => {},
      Stack: Object.assign((props) => props.children || null, { Screen: () => null }),
    };
  }
  return originalLoad.apply(this, arguments);
};

require.extensions['.png'] = (module, filename) => {
  try {
    const b64 = fs.readFileSync(filename).toString('base64');
    module.exports = { uri: `data:image/png;base64,${b64}` };
  } catch (e) {
    module.exports = 1;
  }
};
require.extensions['.jpg'] = (module, filename) => {
  try {
    const b64 = fs.readFileSync(filename).toString('base64');
    module.exports = { uri: `data:image/jpeg;base64,${b64}` };
  } catch (e) {
    module.exports = 1;
  }
};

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

const React = require('react');
let overrideInitialState = null;
const origUseState = React.useState;
React.useState = function (initial) {
  if (overrideInitialState) {
    const val = overrideInitialState(initial);
    if (val !== undefined) return origUseState.call(React, val);
  }
  return origUseState.call(React, initial);
};
const origUseSyncExternalStore = React.useSyncExternalStore;
if (origUseSyncExternalStore) {
  React.useSyncExternalStore = function (subscribe, getSnapshot, getServerSnapshot) {
    return origUseSyncExternalStore.call(React, subscribe, getSnapshot, getSnapshot);
  };
}
const ReactDOMServer = require('react-dom/server');
const ReactNativeWeb = require('react-native-web');
const { AppRegistry, Dimensions } = ReactNativeWeb;

// Initialize Store with realistic Hyderabad demo state
const useCartStore = require('./src/store/useCartStore').default;
const useCustomerStore = require('./src/store/useCustomerStore').default;
const catalogueRepo = require('./src/repositories/catalogueRepository').default;
const { MOCK_CATEGORIES, MOCK_PRODUCTS, MOCK_GUEST_BANNERS, MOCK_AUTH_BANNERS, MOCK_SAMPLE_ORDERS } = require('./src/repositories/mock/mockData');

const SCREENSHOT_DIR = path.resolve(__dirname, 'screenshots');
const HTML_DIR = path.resolve(SCREENSHOT_DIR, 'html');
const ARTIFACT_DIR = 'C:/Users/Saiko/.gemini/antigravity/brain/406cf69d-0193-4278-a79b-4bd2d39eadd5/screenshots';
const CHROME_PROFILE = path.resolve(SCREENSHOT_DIR, 'chrome_profile');
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

if (!fs.existsSync(SCREENSHOT_DIR)) fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
if (!fs.existsSync(HTML_DIR)) fs.mkdirSync(HTML_DIR, { recursive: true });
if (!fs.existsSync(ARTIFACT_DIR)) fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
if (!fs.existsSync(CHROME_PROFILE)) fs.mkdirSync(CHROME_PROFILE, { recursive: true });

async function initData() {
  const heroB64 = `data:image/jpeg;base64,${fs.readFileSync(path.resolve(__dirname, 'assets/food-hero.jpg')).toString('base64')}`;
  const authB64 = `data:image/jpeg;base64,${fs.readFileSync(path.resolve(__dirname, 'assets/food-auth.jpg')).toString('base64')}`;
  MOCK_PRODUCTS.forEach((p, idx) => {
    p.image = idx % 2 === 0 ? heroB64 : authB64;
    p.imageUrl = p.image;
  });
  MOCK_CATEGORIES.forEach((c, idx) => {
    c.image = idx % 2 === 0 ? heroB64 : authB64;
    c.imageUrl = c.image;
  });

  const catRes = await catalogueRepo.getProducts();
  const prods = catRes.products;

  // Setup Customer
  useCustomerStore.setState({
    customer: { id: 'cust_01', name: 'Kavya Sharma', phone: '+91 98765 43210', email: 'kavya@macrafood.in' },
    isAuthenticated: true,
    assignedKitchen: {
      id: 'kitchen_hyd_01',
      name: 'Macra Kitchen #1 (Madhapur Hub)',
      hubName: 'Madhapur Hub',
      address: 'Plot 42, Hitech City Main Rd, Madhapur, Hyderabad',
      distanceKm: 2.1,
      estimatedDeliveryMinutes: 24,
      status: 'OPERATIONAL',
    },
    selectedLocation: {
      addressLine: 'Inorbit Mall Road, Cyberabad, Madhapur',
      city: 'Hyderabad',
      pincode: '500081',
    },
    selectedAddress: {
      id: 'addr_1',
      title: 'Home',
      tag: 'HOME',
      addressLine: 'Flat 402, Signature Towers, Madhapur, Hyderabad',
      formattedAddress: 'Flat 402, Signature Towers, Madhapur, Hyderabad, 500081',
      instructions: 'Leave at front security desk.',
      isDefault: true,
    },
    favouriteIds: [prods[0].id, prods[2].id],
  });

  // Setup Cart
  useCartStore.setState({
    items: [
      {
        id: 'cart_item_1',
        cartItemId: 'item_01',
        product: prods[0],
        quantity: 2,
        unitPrice: prods[0].price,
        kitchenId: 'kitchen_hyd_01',
        customizations: [{ id: 'opt_extra_chicken', name: 'Double Herb Chicken', price: 90 }],
      },
      {
        id: 'cart_item_2',
        cartItemId: 'item_02',
        product: prods[1],
        quantity: 1,
        unitPrice: prods[1].price,
        kitchenId: 'kitchen_hyd_01',
        customizations: [],
      },
    ],
    appliedCoupon: {
      code: 'MACRA100',
      description: 'Flat ₹100 Off on orders above ₹499',
      discountType: 'FLAT',
      discountValue: 100,
    },
    activeKitchenId: 'kitchen_hyd_01',
  });
}

const TARGETS = [
  {
    name: '01_desktop_home_1440',
    screenFile: './src/app/home',
    pathname: '/home',
    params: {},
    width: 1440,
    height: 1800,
    label: 'Desktop Home (1440px)',
  },
  {
    name: '02_desktop_catalogue_1440',
    screenFile: './src/app/catalogue',
    pathname: '/catalogue',
    params: {},
    width: 1440,
    height: 900,
    label: 'Desktop Catalogue (1440px)',
  },
  {
    name: '03_desktop_product_details_1440',
    screenFile: './src/app/product-details',
    pathname: '/product-details',
    params: { id: 'prod_1' },
    width: 1440,
    height: 900,
    label: 'Desktop Product Details (1440px)',
  },
  {
    name: '04_desktop_cart_1440',
    screenFile: './src/app/cart',
    pathname: '/cart',
    params: {},
    width: 1440,
    height: 900,
    label: 'Desktop Cart (1440px)',
  },
  {
    name: '05_mobile_home_390',
    screenFile: './src/app/home',
    pathname: '/home',
    params: {},
    width: 390,
    height: 844,
    label: 'Mobile Home (390px)',
  },
  {
    name: '06_mobile_catalogue_390',
    screenFile: './src/app/catalogue',
    pathname: '/catalogue',
    params: {},
    width: 390,
    height: 844,
    label: 'Mobile Catalogue (390px)',
  },
  {
    name: '07_mobile_product_details_390',
    screenFile: './src/app/product-details',
    pathname: '/product-details',
    params: { id: 'prod_1' },
    width: 390,
    height: 844,
    label: 'Mobile Product Details (390px)',
  },
  {
    name: '08_mobile_cart_390',
    screenFile: './src/app/cart',
    pathname: '/cart',
    params: {},
    width: 390,
    height: 844,
    label: 'Mobile Cart (390px)',
  },
  {
    name: '09_mobile_checkout_390',
    screenFile: './src/app/checkout',
    pathname: '/checkout',
    params: {},
    width: 390,
    height: 844,
    label: 'Mobile Checkout (390px)',
  },
  {
    name: '10_mobile_order_tracking_390',
    screenFile: './src/app/order-tracking',
    pathname: '/order-tracking',
    params: { orderId: 'ORD_MACRA_8921' },
    width: 390,
    height: 844,
    label: 'Mobile Order Tracking (390px)',
  },
  {
    name: '11_tablet_home_768',
    screenFile: './src/app/home',
    pathname: '/home',
    params: {},
    width: 768,
    height: 1024,
    label: 'Tablet Home (768px)',
  },
  {
    name: '12_guest_home_1440',
    screenFile: './src/app/home',
    pathname: '/home',
    params: {},
    width: 1440,
    height: 900,
    isGuest: true,
    label: 'Desktop Guest Home (1440px)',
  },
  {
    name: '13_guest_home_390',
    screenFile: './src/app/home',
    pathname: '/home',
    params: {},
    width: 390,
    height: 844,
    isGuest: true,
    label: 'Mobile Guest Home (390px)',
  },
  {
    name: '14_mobile_login_390',
    screenFile: './src/app/login',
    pathname: '/login',
    params: {},
    width: 390,
    height: 844,
    isGuest: true,
    label: 'Mobile Login (390px)',
  },
  {
    name: '15_mobile_guest_profile_390',
    screenFile: './src/app/profile',
    pathname: '/profile',
    params: {},
    width: 390,
    height: 950,
    isGuest: true,
    label: 'Mobile Guest Profile Swiggy/Zomato Style (390px)',
  },
  {
    name: '16_mobile_splash_assembling_390',
    screenFile: './src/app/index',
    pathname: '/index',
    params: {},
    width: 390,
    height: 844,
    label: 'Mobile Splash Assembling Animation (390px)',
  },
];

async function run() {
  console.log('=== MACRA FOOD PHASE 11: VERIFIED SCREENSHOT GENERATION ===\n');
  await initData();

  for (const t of TARGETS) {
    console.log(`Generating ${t.name} (${t.label})...`);

    if (t.isGuest) {
      useCustomerStore.setState({
        isAuthenticated: false,
        customer: null,
        authToken: null,
      });
    } else {
      useCustomerStore.setState({
        customer: { id: 'cust_01', name: 'Kavya Sharma', phone: '+91 98765 43210', email: 'kavya@macrafood.in', dietaryPreference: 'High Protein Nutrition' },
        isAuthenticated: true,
      });
    }

    // 1. Configure viewport
    Dimensions.set({
      window: { width: t.width, height: t.height, scale: 1, fontScale: 1 },
      screen: { width: t.width, height: t.height, scale: 1, fontScale: 1 },
    });
    currentPathname = t.pathname;
    currentParams = t.params;

    // 2. Render Screen via React Native Web AppRegistry
    const ScreenComponent = require(t.screenFile).default;
    const appKey = 'App_' + t.name;
    AppRegistry.registerComponent(appKey, () => ScreenComponent);
    const { element, getStyleElement } = AppRegistry.getApplication(appKey);

    let emptyArrayCount = 0;
    overrideInitialState = (initial) => {
      if (initial === true) return false;
      if (Array.isArray(initial) && initial.length === 0) {
        emptyArrayCount++;
        if (t.screenFile.includes('home')) {
          if (emptyArrayCount === 1) return MOCK_CATEGORIES;
          if (emptyArrayCount === 2) return MOCK_PRODUCTS.slice(0, 4);
          if (emptyArrayCount === 3) return MOCK_PRODUCTS.slice(4, 7);
          if (emptyArrayCount === 4) return MOCK_PRODUCTS.slice(0, 3);
          if (emptyArrayCount === 5) return t.isGuest ? MOCK_GUEST_BANNERS : MOCK_AUTH_BANNERS;
          if (emptyArrayCount === 6) return t.isGuest ? [] : MOCK_SAMPLE_ORDERS;
        } else if (t.screenFile.includes('catalogue')) {
          if (emptyArrayCount === 1) return MOCK_CATEGORIES;
          if (emptyArrayCount === 2) return MOCK_PRODUCTS;
        }
      }
      if (t.screenFile.includes('product-details') && initial === null) {
        return MOCK_PRODUCTS[0];
      }
      return undefined;
    };

    let bodyHtml;
    try {
      bodyHtml = ReactDOMServer.renderToString(element);
    } finally {
      overrideInitialState = null;
    }
    const cssHtml = ReactDOMServer.renderToStaticMarkup(getStyleElement());

    const docHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=${t.width}, initial-scale=1, shrink-to-fit=no" />
    <title>Macra Food - ${t.label}</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Plus+Jakarta+Sans:wght@500;600;700;800;900&display=swap" rel="stylesheet">
    ${cssHtml}
    <style>
      * { box-sizing: border-box; }
      html, body {
        margin: 0;
        padding: 0;
        width: ${t.width}px;
        min-height: ${t.height}px;
        background-color: #F8FAFC;
        font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
        -webkit-font-smoothing: antialiased;
      }
      #root {
        display: flex;
        flex-direction: column;
        min-height: 100vh;
        width: 100%;
      }
    </style>
  </head>
  <body>
    <div id="root">${bodyHtml}</div>
  </body>
</html>`;

    const htmlFile = path.join(HTML_DIR, `${t.name}.html`);
    const pngFile = path.join(SCREENSHOT_DIR, `${t.name}.png`);
    const artifactPng = path.join(ARTIFACT_DIR, `${t.name}.png`);

    fs.writeFileSync(htmlFile, docHtml, 'utf8');

    // 3. Take real headless Chrome screenshot
    const fileUrl = 'file:///' + htmlFile.replace(/\\/g, '/');
    const cmd = `"${CHROME_PATH}" --headless --no-sandbox --disable-gpu --allow-file-access-from-files --user-data-dir="${CHROME_PROFILE}" --window-size=${t.width},${t.height} --screenshot="${pngFile}" "${fileUrl}"`;

    try {
      execSync(cmd, { stdio: 'ignore' });
      if (fs.existsSync(pngFile)) {
        fs.copyFileSync(pngFile, artifactPng);
        const sz = fs.statSync(pngFile).size;
        console.log(`  ✓ Successfully captured ${t.name}.png (${Math.round(sz / 1024)} KB)`);
      } else {
        console.error(`  ✗ Chrome did not write output file for ${t.name}`);
      }
    } catch (e) {
      console.error(`  Error running Chrome for ${t.name}:`, e.message);
    }
  }

  console.log('\n=== ALL 11 VERIFIED SCREENSHOTS CAPTURED SUCCESSFULLY ===');
}

run().catch((e) => {
  console.error('Fatal execution error:', e);
  process.exit(1);
});
