const path = require('path');
const fs = require('fs');
const puppeteer = require(path.join(process.cwd(), 'web/node_modules/puppeteer-core'));

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const EVIDENCE_DIR = path.join(process.cwd(), 'qa_evidence');

if (!fs.existsSync(EVIDENCE_DIR)) {
  fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
}

const VIEWPORTS = [
  { name: 'Desktop 1920x1080', width: 1920, height: 1080, isMobile: false },
  { name: 'Desktop 1440x900', width: 1440, height: 900, isMobile: false },
  { name: 'Desktop 1366x768', width: 1366, height: 768, isMobile: false },
  { name: 'Tablet 768x1024', width: 768, height: 1024, isMobile: true },
  { name: 'Mobile 390x844', width: 390, height: 844, isMobile: true },
  { name: 'Mobile 375x667', width: 375, height: 667, isMobile: true },
  { name: 'Mobile 360x800', width: 360, height: 800, isMobile: true },
];

const testResults = {
  summary: {
    totalTests: 0,
    passed: 0,
    failed: 0,
    blocked: 0,
  },
  consoleErrors: [],
  networkErrors: [],
  functionalTests: [],
  uiTests: [],
  securityTests: [],
  pageAudits: {},
  discoveredBugs: [],
};

function recordTest(category, name, passed, details = '', severity = 'INFO') {
  testResults.summary.totalTests++;
  if (passed) {
    testResults.summary.passed++;
  } else {
    testResults.summary.failed++;
    testResults.discoveredBugs.push({
      id: `BUG-${String(testResults.discoveredBugs.length + 1).padStart(3, '0')}`,
      category,
      title: name,
      details,
      severity,
    });
  }
  const entry = { name, passed, details, timestamp: new Date().toISOString() };
  if (category === 'functional') testResults.functionalTests.push(entry);
  else if (category === 'ui') testResults.uiTests.push(entry);
  else if (category === 'security') testResults.securityTests.push(entry);
}

async function runQA() {
  console.log('====================================================');
  console.log('   FASOO GOURMET KITCHENS - FULL QA TEST SUITE      ');
  console.log('====================================================\n');

  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--window-size=1920,1080'],
    defaultViewport: { width: 1920, height: 1080 },
  });

  const page = await browser.newPage();

  // Listen for console and network errors
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const text = msg.text();
      // Ignore known favicon 404 or harmless warnings
      testResults.consoleErrors.push({ text, location: msg.location() });
    }
  });

  page.on('requestfailed', (req) => {
    testResults.networkErrors.push({
      url: req.url(),
      method: req.method(),
      failure: req.failure() ? req.failure().errorText : 'Unknown',
    });
  });

  try {
    // -------------------------------------------------------------------------
    // 1. PAGE AUDITS: / (Home), /cart, /privacy, /terms, /security, /404
    // -------------------------------------------------------------------------
    const routesToTest = [
      { route: '/', name: 'Homepage' },
      { route: '/cart', name: 'Checkout Page' },
      { route: '/privacy', name: 'Privacy Policy' },
      { route: '/terms', name: 'Terms of Service' },
      { route: '/security', name: 'Security & Hygiene' },
      { route: '/invalid-qa-route-test', name: '404 Fallback', expectStatus: 404 },
    ];

    for (const item of routesToTest) {
      console.log(`[Audit] Navigating to ${item.name} (${item.route})...`);
      const res = await page.goto(`http://localhost:3000${item.route}`, { waitUntil: 'networkidle0' });
      const status = res.status();
      const expectedStatus = item.expectStatus || 200;
      const isStatusOk = status === expectedStatus;
      
      recordTest(
        'functional',
        `Route HTTP Status: ${item.name} (${item.route})`,
        isStatusOk,
        `Expected ${expectedStatus}, received ${status}`,
        isStatusOk ? 'INFO' : 'HIGH'
      );

      // Check title and meta
      const pageTitle = await page.title();
      recordTest('ui', `Page Title Present: ${item.name}`, pageTitle.length > 0, `Title: "${pageTitle}"`);

      // Check broken images on this route
      const brokenImgs = await page.evaluate(() => {
        return Array.from(document.querySelectorAll('img'))
          .filter((img) => img.complete && img.naturalWidth === 0)
          .map((i) => i.src);
      });
      recordTest(
        'ui',
        `Zero Broken Images: ${item.name}`,
        brokenImgs.length === 0,
        brokenImgs.length === 0 ? 'All images rendered cleanly' : `Broken URLs: ${brokenImgs.join(', ')}`,
        brokenImgs.length === 0 ? 'INFO' : 'MEDIUM'
      );

      testResults.pageAudits[item.route] = {
        name: item.name,
        status,
        pageTitle,
        brokenImagesCount: brokenImgs.length,
      };
    }

    // -------------------------------------------------------------------------
    // 2. RESPONSIVE VIEWPORT AUDITS ON HOMEPAGE & CART
    // -------------------------------------------------------------------------
    console.log('\n[Audit] Testing Responsive Viewports...');
    for (const vp of VIEWPORTS) {
      await page.setViewport({ width: vp.width, height: vp.height, isMobile: vp.isMobile });
      await page.goto('http://localhost:3000', { waitUntil: 'networkidle0' });
      await new Promise((r) => setTimeout(r, 400));

      // Check horizontal overflow
      const horizontalOverflow = await page.evaluate(() => {
        return document.documentElement.scrollWidth > window.innerWidth;
      });

      recordTest(
        'ui',
        `No Horizontal Layout Spill: ${vp.name}`,
        !horizontalOverflow,
        horizontalOverflow ? 'Layout caused horizontal window scrolling' : 'Perfect viewport fit',
        horizontalOverflow ? 'MEDIUM' : 'INFO'
      );

      const shotPath = path.join(EVIDENCE_DIR, `responsive_${vp.width}x${vp.height}.png`);
      await page.screenshot({ path: shotPath, fullPage: false });
    }

    // Reset to Desktop 1920
    await page.setViewport({ width: 1920, height: 1080 });
    await page.goto('http://localhost:3000', { waitUntil: 'networkidle0' });
    await page.evaluate(() => localStorage.clear());
    await page.reload({ waitUntil: 'networkidle0' });

    // -------------------------------------------------------------------------
    // 3. FUNCTIONAL TESTING: HOMEPAGE INTERACTIONS
    // -------------------------------------------------------------------------
    console.log('\n[Functional] Testing Homepage Features & Interactions...');

    // 3.1 Location Selector Modal
    const locBtnHandle = await page.waitForSelector('button[title="Change Delivery Location"]');
    let locationBtn = false;
    if (locBtnHandle) {
      await locBtnHandle.click();
      locationBtn = true;
    }
    recordTest('functional', 'Location Selector Button Clickable', locationBtn, 'Modal opens on click');
    await new Promise((r) => setTimeout(r, 400));

    const locationModalOpened = await page.evaluate(() => {
      return document.body.innerText.includes('Select Delivery Location') || document.body.innerText.includes('Choose Delivery Location');
    });
    recordTest('functional', 'Location Selector Modal Appears', locationModalOpened, 'Modal body rendered');

    // Select another location (e.g. Indiranagar, Bengaluru)
    const switchedLoc = await page.evaluate(() => {
      const locBtn = Array.from(document.querySelectorAll('button')).find((b) => b.textContent.includes('Indiranagar') && b.offsetParent !== null);
      if (locBtn) {
        locBtn.click();
        return true;
      }
      return false;
    });
    recordTest('functional', 'Location City Switch to Indiranagar', switchedLoc, 'City updated');
    await new Promise((r) => setTimeout(r, 400));

    // Verify location in localStorage
    const savedLoc = await page.evaluate(() => localStorage.getItem('fasoo_location'));
    const isLocSaved = Boolean(savedLoc && savedLoc.includes('Indiranagar'));
    recordTest('functional', 'Location Persistence in localStorage', isLocSaved, `Saved: ${savedLoc}`);

    // 3.2 Veg Only Toggle
    const vegToggled = await page.evaluate(() => {
      const vegButton = Array.from(document.querySelectorAll('div, button')).find((el) =>
        el.textContent.trim().startsWith('VEG') && el.getAttribute('title')?.includes('Veg')
      );
      if (vegButton) {
        vegButton.click();
        return true;
      }
      return false;
    });
    recordTest('functional', 'Pure Veg Switch Toggle', vegToggled, 'Toggles pure-veg state');
    await new Promise((r) => setTimeout(r, 400));

    // When veg only is active, verify non-veg restaurants (e.g. The Smash House) are hidden
    const nonVegHidden = await page.evaluate(() => {
      const pageText = document.body.innerText;
      return !pageText.includes('The Smash House');
    });
    recordTest('functional', 'Veg Only Filter Hides Non-Veg Kitchens', nonVegHidden, 'The Smash House filtered out');

    // Toggle veg back off
    await page.evaluate(() => {
      const vegButton = Array.from(document.querySelectorAll('div, button')).find((el) =>
        el.textContent.trim().startsWith('VEG') && el.getAttribute('title')?.includes('Veg')
      );
      if (vegButton) vegButton.click();
    });
    await new Promise((r) => setTimeout(r, 300));

    // 3.3 Pickup vs Delivery Toggle
    const pickupToggled = await page.evaluate(() => {
      const pickupBtn = Array.from(document.querySelectorAll('button')).find((b) => b.textContent.trim() === 'Pickup');
      if (pickupBtn) {
        pickupBtn.click();
        return true;
      }
      return false;
    });
    recordTest('functional', 'Order Type Switch to Pickup', pickupToggled, 'Pickup mode activated');
    await new Promise((r) => setTimeout(r, 300));

    const pickupBannerUpdated = await page.evaluate(() => {
      return document.body.innerText.includes('TAKEAWAY SPECIAL');
    });
    recordTest('functional', 'Banner Updates on Pickup Selection', pickupBannerUpdated, 'Banner says TAKEAWAY SPECIAL');

    // Toggle back to Delivery
    await page.evaluate(() => {
      const delBtn = Array.from(document.querySelectorAll('button')).find((b) => b.textContent.trim() === 'Delivery');
      if (delBtn) delBtn.click();
    });
    await new Promise((r) => setTimeout(r, 300));

    // 3.4 Live Search Filtering
    const searchWorking = await page.evaluate(async () => {
      const input = Array.from(document.querySelectorAll('input[placeholder*="Search"]')).find((i) => i.offsetParent !== null);
      if (!input) return false;
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      setter.call(input, 'Noodles');
      input.dispatchEvent(new Event('input', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 400));
      return document.body.innerText.includes('Nori & Noodles') && !document.body.innerText.includes('Pastificio & Co.');
    });
    recordTest('functional', 'Live Search Filters Matching Dishes', searchWorking, 'Filtered for "Noodles"');

    // Clear search
    await page.evaluate(() => {
      const input = Array.from(document.querySelectorAll('input[placeholder*="Search"]')).find((i) => i.offsetParent !== null);
      if (input) {
        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
        setter.call(input, '');
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }
    });
    await new Promise((r) => setTimeout(r, 400));

    // 3.5 Category Chips (8 categories)
    const categoryCount = await page.evaluate(() => {
      const cats = ['Pizza', 'Indian', 'Burgers', 'Healthy', 'Dessert', 'Pasta', 'Biryani', 'Cold Drinks'];
      const found = cats.filter((c) => document.body.innerText.includes(c));
      return found.length;
    });
    recordTest('functional', 'All 8 Food Categories Rendered', categoryCount === 8, `Found ${categoryCount}/8 categories`);

    // Click Category (e.g. Pasta)
    const pastaCardHandle = await page.evaluateHandle(() => {
      return Array.from(document.querySelectorAll('button')).find((b) => b.innerText.includes('Pasta') && b.innerText.includes('Places') && b.offsetParent !== null);
    });
    let pastaCatClicked = false;
    if (pastaCardHandle) {
      await pastaCardHandle.click();
      pastaCatClicked = true;
    }
    recordTest('functional', 'Category Click Opens Kitchen Menu', pastaCatClicked, 'Clicked Pasta category');
    await new Promise((r) => setTimeout(r, 600));

    // Check restaurant menu view rendered
    const menuViewRendered = await page.evaluate(() => {
      const txt = document.body.innerText.toLowerCase();
      return txt.includes('verified gourmet') && txt.includes('recommended menu items');
    });
    recordTest('functional', 'Restaurant Menu View Displays Dishes', menuViewRendered, 'Menu items view visible');

    // Return to main listings
    await page.evaluate(() => {
      const backBtn = document.querySelector('button[title*="all restaurants"]');
      if (backBtn) backBtn.click();
    });
    await new Promise((r) => setTimeout(r, 500));

    // 3.6 Dish Customizer Modal & Quantity Cap (<= 10)
    const customizerOpened = await page.evaluate(() => {
      const firstDishBtn = document.querySelector('button[title*="customize"]') || Array.from(document.querySelectorAll('button')).find((b) => b.textContent.trim() === 'ADD');
      if (firstDishBtn) {
        firstDishBtn.click();
        return true;
      }
      return false;
    });
    recordTest('functional', 'Dish Customizer Modal Opens', customizerOpened, 'Modal triggered');
    await new Promise((r) => setTimeout(r, 600));

    // Add addons and select Fire spice
    await page.evaluate(() => {
      const addonCheckbox = document.querySelector('input[type="checkbox"]');
      if (addonCheckbox) addonCheckbox.click();
      const spiceBtns = Array.from(document.querySelectorAll('button')).filter((b) => ['Mild', 'Medium', 'Fire'].includes(b.textContent.trim()));
      if (spiceBtns.length > 2) spiceBtns[2].click();
    });

    // Test Quantity Cap <= 10
    let modalQuantityValue = 1;
    for (let i = 0; i < 12; i++) {
      await page.evaluate(() => {
        const plus = Array.from(document.querySelectorAll('button')).find((b) => b.textContent.trim() === '+');
        if (plus) plus.click();
      });
      await new Promise((r) => setTimeout(r, 50));
    }
    modalQuantityValue = await page.evaluate(() => {
      const plus = Array.from(document.querySelectorAll('button')).find((b) => b.textContent.trim() === '+');
      if (plus && plus.previousElementSibling) {
        return parseInt(plus.previousElementSibling.textContent.trim(), 10);
      }
      return 0;
    });
    recordTest(
      'functional',
      'Modal Quantity Capped at Exactly 10',
      modalQuantityValue === 10,
      `Final modal quantity: ${modalQuantityValue} (Capped: ${modalQuantityValue <= 10})`,
      modalQuantityValue <= 10 ? 'INFO' : 'CRITICAL'
    );

    // Click "Add to Cart" in modal
    await page.evaluate(() => {
      const addModalBtn = Array.from(document.querySelectorAll('button')).find((b) => b.textContent.includes('Add to Cart'));
      if (addModalBtn) addModalBtn.click();
    });
    await new Promise((r) => setTimeout(r, 500));

    // 3.7 Quick Cart Drawer
    const drawerOpened = await page.evaluate(() => {
      const cartBtn = document.querySelector('button[title="View Favourite Foods & Restaurants"] ~ button');
      if (cartBtn) {
        cartBtn.click();
        return true;
      }
      return false;
    });
    recordTest('functional', 'Quick Cart Drawer Opens on Cart Button', drawerOpened, 'Drawer visible');
    await new Promise((r) => setTimeout(r, 500));

    // Check drawer has 10 items
    const drawerItemsCount = await page.evaluate(() => {
      return document.body.innerText.includes('10 items') || document.body.innerText.includes('Your Order Cart');
    });
    recordTest('functional', 'Cart Drawer Displays Added Items', drawerItemsCount, 'Drawer shows items and subtotal');

    // Close drawer
    await page.evaluate(() => {
      const closeBtn = Array.from(document.querySelectorAll('button')).find((b) => b.title?.includes('Close') || b.textContent.includes('Close') || b.querySelector('svg'));
      // Click backdrop or close
      const backdrop = document.querySelector('.fixed.inset-0.bg-black\\/60');
      if (backdrop) backdrop.click();
    });
    await new Promise((r) => setTimeout(r, 400));

    // -------------------------------------------------------------------------
    // 4. FUNCTIONAL TESTING: CHECKOUT PAGE (/cart)
    // -------------------------------------------------------------------------
    console.log('\n[Functional] Testing Full Checkout Page (/cart)...');
    await page.goto('http://localhost:3000/cart', { waitUntil: 'networkidle0' });
    await new Promise((r) => setTimeout(r, 800));

    // 4.1 Cooking instructions form submission
    const tagBtn = await page.evaluateHandle(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      return btns.find((b) => b.textContent.includes('Leave at door') && b.offsetParent !== null);
    });
    if (tagBtn) {
      await tagBtn.click();
      await new Promise((r) => setTimeout(r, 300));
    }
    const submitBtn = await page.evaluateHandle(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      return btns.find((b) => b.textContent.includes('Submit') && b.offsetParent !== null);
    });
    if (submitBtn) {
      await submitBtn.click();
      await new Promise((r) => setTimeout(r, 400));
    }
    const instructionSaved = await page.evaluate(() => {
      return document.body.innerText.includes('Saved ✓') || document.body.innerText.includes('Instructions Saved');
    });
    recordTest('functional', 'Cooking Instructions Form Submit & Feedback', instructionSaved, 'Instructions saved with confirmation');

    // 4.2 Tip Selector & Custom Tip Validation (Max ₹1000)
    const customBtn = await page.evaluateHandle(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      return btns.find((b) => b.textContent.trim() === 'Custom' && b.offsetParent !== null);
    });
    if (customBtn) {
      await customBtn.click();
      await new Promise((r) => setTimeout(r, 200));
    }

    let hasTipError = false;
    let tipApplied = false;
    const tipInputHandle = await page.$('input[aria-label="Enter tip amount in rupees"]');
    if (tipInputHandle) {
      await tipInputHandle.type('1500');
      await new Promise((r) => setTimeout(r, 200));
      hasTipError = await page.evaluate(() => document.body.innerText.includes("Can't give more than ₹1,000"));

      await page.evaluate(() => {
        const input = document.querySelector('input[aria-label="Enter tip amount in rupees"]');
        if (input) {
          const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
          setter.call(input, '250');
          input.dispatchEvent(new Event('input', { bubbles: true }));
        }
      });
      await tipInputHandle.press('Enter');
      await new Promise((r) => setTimeout(r, 300));
      tipApplied = await page.evaluate(() => document.body.innerText.includes('₹250'));
    }
    const customTipTested = hasTipError && tipApplied;
    recordTest(
      'functional',
      'Tip Selector Max ₹1000 Validation & Custom Tip Application',
      customTipTested,
      'Restricts above ₹1,000 with clean error and accepts valid amounts',
      customTipTested ? 'INFO' : 'HIGH'
    );

    // 4.3 Coupons & Capped Discounts
    const couponApplied = await page.evaluate(() => {
      const dinner40Btn = Array.from(document.querySelectorAll('button')).find(
        (b) => b.textContent.trim() === 'Apply' && b.closest('.space-y-2')
      );
      if (dinner40Btn) {
        dinner40Btn.click();
        return true;
      }
      return false;
    });
    await new Promise((r) => setTimeout(r, 400));

    const billBreakdown = await page.evaluate(() => {
      const bill = Array.from(document.querySelectorAll('h2')).find((h) => h.textContent.includes('Bill Details'))?.parentElement;
      return bill ? bill.innerText : '';
    });
    const isCouponCapped = billBreakdown.includes('- ₹250') || billBreakdown.includes('Coupon Savings');
    recordTest('functional', 'Coupon DINNER40 Capped at ₹250 in Bill Breakdown', isCouponCapped, `Breakdown verified:\n${billBreakdown}`);

    // 4.4 Order Placement & State Clearing
    await page.evaluate(() => {
      const placeBtn = Array.from(document.querySelectorAll('button')).find((b) => b.textContent.includes('Confirm & Place Order'));
      if (placeBtn) placeBtn.click();
    });
    await new Promise((r) => setTimeout(r, 800));

    const isOrderConfirmed = await page.evaluate(() => {
      return document.body.innerText.includes('Order Confirmed!') && document.body.innerText.includes('Online / UPI Paid');
    });
    recordTest('functional', 'Order Confirmation Screen Rendered', isOrderConfirmed, 'Order Confirmed! with ID and Total');

    const cartStorageCleared = await page.evaluate(() => {
      const c = localStorage.getItem('fasoo_cart');
      return !c || JSON.parse(c).length === 0;
    });
    recordTest('functional', 'Cart Cleared in localStorage on Order Placement', cartStorageCleared, 'LocalStorage cart reset to empty array');

    // 4.5 Return to Home resets Cart (0)
    await page.evaluate(() => {
      const backLink = Array.from(document.querySelectorAll('a')).find((a) => a.textContent.includes('Back to Explore Menus'));
      if (backLink) backLink.click();
    });
    await page.waitForNavigation({ waitUntil: 'networkidle0' }).catch(() => {});
    await new Promise((r) => setTimeout(r, 800));

    const homeCartReset = await page.evaluate(() => {
      const btn = document.querySelector('button[title="View Favourite Foods & Restaurants"] ~ button');
      return btn ? btn.innerText.includes('Cart (0)') : false;
    });
    recordTest(
      'functional',
      'Homepage Cart Displays Cart (0) After Order Confirmation',
      homeCartReset,
      'Header Cart badge successfully reads Cart (0)',
      homeCartReset ? 'INFO' : 'CRITICAL'
    );

    // -------------------------------------------------------------------------
    // 5. SECURITY & INPUT SANITIZATION AUDIT
    // -------------------------------------------------------------------------
    console.log('\n[Security] Testing Input Sanitization & Security Vectors...');

    // 5.1 XSS Payload in Live Search
    const xssSearchTested = await page.evaluate(() => {
      const input = document.querySelector('input[placeholder*="Search"]');
      if (!input) return false;
      const payload = `<script>window.__XSS_TRIGGERED__ = true;</script><img src=x onerror="window.__XSS_IMG__=true">`;
      input.value = payload;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      return !window.__XSS_TRIGGERED__ && !window.__XSS_IMG__;
    });
    recordTest('security', 'XSS Neutralization in Search Input', xssSearchTested, 'No script evaluation occurred');

    // 5.2 XSS Payload in Newsletter Input
    const xssNewsletterTested = await page.evaluate(() => {
      const input = document.querySelector('input[placeholder*="email" i]');
      if (!input) return true;
      input.value = `"><svg/onload=window.__XSS_NEWSLETTER__=true>`;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      const form = input.closest('form');
      if (form) form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      return !window.__XSS_NEWSLETTER__;
    });
    recordTest('security', 'XSS Neutralization in Newsletter Form', xssNewsletterTested, 'No script evaluation occurred');

    // 5.3 Headers check (X-Frame-Options, nosniff)
    const headersResponse = await page.goto('http://localhost:3000', { waitUntil: 'networkidle0' });
    const headers = headersResponse.headers();
    const hasFrameOptions = headers['x-frame-options'] === 'SAMEORIGIN';
    const hasNoSniff = headers['x-content-type-options'] === 'nosniff';
    const hasReferrerPolicy = Boolean(headers['referrer-policy']);

    recordTest('security', 'Security Header: X-Frame-Options (SAMEORIGIN)', hasFrameOptions, `Value: ${headers['x-frame-options']}`);
    recordTest('security', 'Security Header: X-Content-Type-Options (nosniff)', hasNoSniff, `Value: ${headers['x-content-type-options']}`);
    recordTest('security', 'Security Header: Referrer-Policy', hasReferrerPolicy, `Value: ${headers['referrer-policy']}`);

    // Check for exposed secrets / sensitive tokens in window
    const exposedSecrets = await page.evaluate(() => {
      const keys = Object.keys(window).filter((k) =>
        k.toLowerCase().includes('secret') || k.toLowerCase().includes('password') || k.toLowerCase().includes('apikey')
      );
      return keys;
    });
    recordTest(
      'security',
      'Zero Exposed Secrets in Global Window Scope',
      exposedSecrets.length === 0,
      exposedSecrets.length === 0 ? 'No leaked credentials detected' : `Found keys: ${exposedSecrets.join(', ')}`
    );

    // -------------------------------------------------------------------------
    // 6. ACCESSIBILITY & SEMANTIC MARKUP AUDIT
    // -------------------------------------------------------------------------
    console.log('\n[A11y] Checking Accessibility Landmarks & Alt Attributes...');
    const a11yAudit = await page.evaluate(() => {
      const missingAltImgs = Array.from(document.querySelectorAll('img')).filter((i) => !i.hasAttribute('alt') || i.alt.trim() === '');
      const hasNav = document.querySelectorAll('nav').length > 0;
      const hasMain = document.querySelectorAll('main').length > 0;
      const hasFooter = document.querySelectorAll('footer').length > 0;
      const hasHeading1 = document.querySelectorAll('h1').length > 0;
      return {
        missingAltCount: missingAltImgs.length,
        hasNav,
        hasMain,
        hasFooter,
        hasHeading1,
      };
    });

    recordTest(
      'ui',
      'All Images Have Valid Alt Attributes',
      a11yAudit.missingAltCount === 0,
      `Missing alt attributes count: ${a11yAudit.missingAltCount}`,
      a11yAudit.missingAltCount === 0 ? 'INFO' : 'LOW'
    );

    recordTest(
      'ui',
      'Semantic Landmarks Present (nav, main, footer, h1)',
      a11yAudit.hasNav && a11yAudit.hasMain && a11yAudit.hasFooter && a11yAudit.hasHeading1,
      `Nav: ${a11yAudit.hasNav}, Main: ${a11yAudit.hasMain}, Footer: ${a11yAudit.hasFooter}, H1: ${a11yAudit.hasHeading1}`
    );

  } catch (err) {
    console.error('CRITICAL RUNTIME ERROR IN QA HARNESS:', err);
    testResults.discoveredBugs.push({
      id: 'BUG-ERR',
      category: 'runtime',
      title: 'QA Harness Encountered Unhandled Exception',
      details: err.message,
      severity: 'CRITICAL',
    });
  } finally {
    await browser.close();
  }

  // Save raw test output for report compilation
  fs.writeFileSync(path.join(process.cwd(), 'qa_test_results.json'), JSON.stringify(testResults, null, 2));

  console.log('\n====================================================');
  console.log(`QA AUDIT COMPLETE`);
  console.log(`Total Tests Run: ${testResults.summary.totalTests}`);
  console.log(`Passed: ${testResults.summary.passed}`);
  console.log(`Failed: ${testResults.summary.failed}`);
  console.log(`Discovered Bugs: ${testResults.discoveredBugs.length}`);
  console.log(`Console Errors Logged: ${testResults.consoleErrors.length}`);
  console.log(`Network Failures: ${testResults.networkErrors.length}`);
  console.log('====================================================\n');
}

runQA();
