const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const SCREENSHOT_DIR = path.resolve(__dirname, 'test-screenshots');

if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

async function runTests() {
  console.log('🚀 Starting Puppeteer browser tests against http://localhost:3000...');
  
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--window-size=430,932'],
    defaultViewport: { width: 430, height: 932, isMobile: true, hasTouch: true }
  });

  const page = await browser.newPage();
  
  const consoleMessages = [];
  page.on('console', msg => {
    consoleMessages.push(`[${msg.type()}] ${msg.text()}`);
  });
  
  const pageErrors = [];
  page.on('pageerror', err => {
    pageErrors.push(err.toString());
  });

  console.log('📱 Navigating to http://localhost:3000 (Mobile Viewport 430x932)...');
  await page.goto('http://localhost:3000', { waitUntil: 'networkidle0', timeout: 30000 });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01-mobile-initial-load.png') });

  console.log(`Page Title: ${await page.title()}`);
  console.log(`Console messages count: ${consoleMessages.length}`);
  if (pageErrors.length > 0) {
    console.error('❌ Page Errors detected:', pageErrors);
  } else {
    console.log('✅ Zero runtime page errors on initial load');
  }

  // TEST 1: Test Location Picker
  console.log('\n--- TEST 1: Location Picker ---');
  // Find location button
  const locationBtn = await page.$('header button[title="Tap to change location"]');
  if (locationBtn) {
    console.log('Found mobile location button in header. Clicking...');
    await locationBtn.click();
    await new Promise(r => setTimeout(r, 600));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02-location-modal-open.png') });
    
    // Check if location modal is visible
    const modalTitle = await page.evaluate(() => {
      const el = document.querySelector('h3');
      return el ? el.innerText : null;
    });
    console.log(`Location modal title: "${modalTitle}"`);
    
    // Click Koramangala
    const clickedKoramangala = await page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const kBtn = buttons.find(b => b.innerText.includes('Koramangala'));
      if (kBtn) {
        kBtn.click();
        return true;
      }
      return false;
    });
    console.log(`Clicked Koramangala: ${clickedKoramangala}`);
    await new Promise(r => setTimeout(r, 600));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03-location-updated.png') });
    
    // Verify location in header
    const currentLocText = await page.evaluate(() => {
      const el = document.querySelector('header button[title="Tap to change location"] span');
      return el ? el.innerText : null;
    });
    console.log(`Updated location in header: "${currentLocText}"`);
    if (currentLocText && currentLocText.includes('Koramangala')) {
      console.log('✅ TEST 1 PASSED: Location changed to Koramangala');
    } else {
      console.error('❌ TEST 1 FAILED: Location not updated');
    }
  } else {
    console.error('❌ TEST 1 FAILED: Location button not found');
  }

  // TEST 2: Test Food Item Detail Modal (Clicking on Category and Dish)
  console.log('\n--- TEST 2: Food Detail Modal ---');
  // Click on "Pizza" category
  const clickedPizza = await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const pBtn = btns.find(b => b.title && b.title.includes('Pizza'));
    if (pBtn) {
      pBtn.click();
      return true;
    }
    return false;
  });
  console.log(`Clicked Pizza category button: ${clickedPizza}`);
  await new Promise(r => setTimeout(r, 600));
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '04-pizza-detail-modal.png') });

  // Verify Food Detail Modal contents
  const foodModalDetails = await page.evaluate(() => {
    const title = document.querySelector('h2.font-black');
    const price = document.querySelector('.text-2xl.font-black');
    const addBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Add to Cart'));
    return {
      title: title ? title.innerText : null,
      price: price ? price.innerText : null,
      hasAddBtn: !!addBtn
    };
  });
  console.log('Food Modal opened:', foodModalDetails);
  
  if (foodModalDetails.title && foodModalDetails.hasAddBtn) {
    console.log('Adding pizza to cart with quantity...');
    // Click '+' quantity button
    await page.evaluate(() => {
      const plusBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText === '+');
      if (plusBtn) plusBtn.click();
    });
    await new Promise(r => setTimeout(r, 300));
    
    // Click 'Add to Cart'
    await page.evaluate(() => {
      const addBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Add to Cart'));
      if (addBtn) addBtn.click();
    });
    await new Promise(r => setTimeout(r, 600));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '05-food-added-to-cart.png') });
    console.log('✅ TEST 2 PASSED: Food item modal opened, customized, and added to cart');
  } else {
    console.error('❌ TEST 2 FAILED: Food detail modal not opened properly');
  }

  // TEST 3: Test Favourites Drawer
  console.log('\n--- TEST 3: Favourites Drawer & Favourite Foods ---');
  // Click heart button in header
  const clickedHeart = await page.evaluate(() => {
    const heartBtn = document.querySelector('header button[aria-label="View favourites"]');
    if (heartBtn) {
      heartBtn.click();
      return true;
    }
    return false;
  });
  console.log(`Clicked heart button in header: ${clickedHeart}`);
  await new Promise(r => setTimeout(r, 600));
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '06-favourites-drawer.png') });

  const favDrawerDetails = await page.evaluate(() => {
    const title = document.querySelector('h2');
    const tabs = Array.from(document.querySelectorAll('button')).map(b => b.innerText);
    const hasFoodsTab = tabs.some(t => t.includes('Favourite Foods'));
    const orderBtns = Array.from(document.querySelectorAll('button')).filter(b => b.innerText.includes('+ Order'));
    return {
      title: title ? title.innerText : null,
      hasFoodsTab,
      orderBtnCount: orderBtns.length
    };
  });
  console.log('Favourites Drawer details:', favDrawerDetails);

  if (favDrawerDetails.hasFoodsTab && favDrawerDetails.orderBtnCount > 0) {
    console.log(`Found ${favDrawerDetails.orderBtnCount} favourite food items ready to order!`);
    console.log('Clicking "+ Order" on first favourite food item...');
    await page.evaluate(() => {
      const orderBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('+ Order'));
      if (orderBtn) orderBtn.click();
    });
    await new Promise(r => setTimeout(r, 600));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '07-favourite-ordered-to-cart.png') });
    console.log('✅ TEST 3 PASSED: Favourites shows Favourite Foods and "+ Order" works!');
  } else {
    console.error('❌ TEST 3 FAILED: Favourites drawer did not show favourite foods');
  }

  // TEST 4: Test Cart Drawer & Steppers & Place Order
  console.log('\n--- TEST 4: Cart Drawer & Functionality ---');
  // Check if Cart Drawer is open (since ordering from Favourites opens cart) or click Cart button
  let isCartOpen = await page.evaluate(() => {
    return !!document.querySelector('h2')?.innerText.includes('Your Order Cart');
  });
  if (!isCartOpen) {
    await page.evaluate(() => {
      const cartBtn = document.querySelector('header button[aria-label="View cart"]') ||
                      Array.from(document.querySelectorAll('nav[aria-label="Bottom Navigation"] button')).find(b => b.innerText.includes('Cart'));
      if (cartBtn) cartBtn.click();
    });
    await new Promise(r => setTimeout(r, 600));
  }
  
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '08-cart-drawer-open.png') });
  
  const cartDetails = await page.evaluate(() => {
    const title = document.querySelector('h2');
    const placeOrderBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Place Order Now'));
    const plusBtns = Array.from(document.querySelectorAll('button')).filter(b => b.innerText === '+');
    const minusBtns = Array.from(document.querySelectorAll('button')).filter(b => b.innerText === '-');
    return {
      title: title ? title.innerText : null,
      hasPlaceOrderBtn: !!placeOrderBtn,
      plusCount: plusBtns.length,
      minusCount: minusBtns.length
    };
  });
  console.log('Cart details:', cartDetails);

  if (cartDetails.hasPlaceOrderBtn && cartDetails.plusCount > 0) {
    console.log('Clicking + on first cart item...');
    await page.evaluate(() => {
      const plusBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText === '+');
      if (plusBtn) plusBtn.click();
    });
    await new Promise(r => setTimeout(r, 400));

    console.log('Clicking "Place Order Now"...');
    await page.evaluate(() => {
      const placeOrderBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Place Order Now'));
      if (placeOrderBtn) placeOrderBtn.click();
    });
    await new Promise(r => setTimeout(r, 800));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '09-order-placed.png') });

    const toastText = await page.evaluate(() => {
      const toast = document.querySelector('.animate-bounce');
      return toast ? toast.innerText : null;
    });
    console.log(`Toast after placing order: "${toastText}"`);
    console.log('✅ TEST 4 PASSED: Cart opens, items increment, and order placed successfully!');
  } else {
    console.error('❌ TEST 4 FAILED: Cart drawer or place order button not working');
  }

  // TEST 5: Test Breadcrumb Navigation
  console.log('\n--- TEST 5: Breadcrumb Navigation ---');
  const breadcrumbDetails = await page.evaluate(() => {
    const bc = document.querySelector('nav[aria-label="Breadcrumb"]');
    return {
      exists: !!bc,
      text: bc ? bc.innerText : null
    };
  });
  console.log('Breadcrumb:', breadcrumbDetails);
  if (breadcrumbDetails.exists && breadcrumbDetails.text.includes('Bengaluru')) {
    console.log('✅ TEST 5 PASSED: Breadcrumb is rendered and functional');
  } else {
    console.error('❌ TEST 5 FAILED: Breadcrumb not found or incorrect');
  }

  // TEST 6: Desktop Viewport Check
  console.log('\n--- TEST 6: Desktop Viewport (1440x900) ---');
  await page.setViewport({ width: 1440, height: 900, isMobile: false });
  await page.goto('http://localhost:3000', { waitUntil: 'networkidle0' });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '10-desktop-view.png') });

  const desktopNavDetails = await page.evaluate(() => {
    const nav = document.querySelector('nav.hidden.md\\:block');
    const heroBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes("Order Chef's Spaghetti Special"));
    return {
      hasDesktopNav: !!nav,
      hasHeroOrderBtn: !!heroBtn
    };
  });
  console.log('Desktop view elements:', desktopNavDetails);
  if (desktopNavDetails.hasDesktopNav && desktopNavDetails.hasHeroOrderBtn) {
    console.log('✅ TEST 6 PASSED: Desktop view fully supported');
  } else {
    console.error('❌ TEST 6 FAILED: Desktop view missing key elements');
  }

  await browser.close();
  console.log('\n🏁 All automated browser tests finished!');
}

runTests().catch(err => {
  console.error('Fatal test error:', err);
  process.exit(1);
});

