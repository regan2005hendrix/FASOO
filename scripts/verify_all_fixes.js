const path = require('path');
const puppeteer = require(path.join(process.cwd(), 'web/node_modules/puppeteer-core'));

async function run() {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const results = [];

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900 });

    // 1. Test BUG-001: Desktop <main> Landmark & aria-labels
    console.log('Testing BUG-001: Desktop <main> landmark & aria-labels...');
    await page.goto('http://localhost:3000/', { waitUntil: 'networkidle0' });
    const desktopMain = await page.$('main#main-content');
    const searchInput = await page.$('input[aria-label="Search dishes, restaurants or cuisines"]');
    results.push({
      test: 'BUG-001 (Desktop <main> landmark)',
      passed: Boolean(desktopMain),
      details: desktopMain ? 'Found <main id="main-content">' : 'Missing <main>'
    });
    results.push({
      test: 'BUG-001 (Search input aria-label)',
      passed: Boolean(searchInput),
      details: searchInput ? 'aria-label verified' : 'Missing aria-label'
    });

    // 2. Test Mobile Viewport <main> Landmark
    console.log('Testing Mobile <main> landmark...');
    await page.setViewport({ width: 390, height: 844 });
    await page.reload({ waitUntil: 'networkidle0' });
    const mobileMain = await page.$('main');
    const mobileSearch = await page.$('input[aria-label="Search restaurants, dishes or cuisines"]');
    results.push({
      test: 'BUG-001 (Mobile <main> landmark)',
      passed: Boolean(mobileMain),
      details: mobileMain ? 'Found <main> on mobile' : 'Missing mobile <main>'
    });
    results.push({
      test: 'BUG-001 (Mobile search aria-label)',
      passed: Boolean(mobileSearch),
      details: mobileSearch ? 'Mobile aria-label verified' : 'Missing'
    });

    // 3. Test BUG-003: Pickup order type toggle and persistence to /cart
    console.log('Testing BUG-003: Pickup persistence...');
    await page.setViewport({ width: 1440, height: 900 });
    await page.goto('http://localhost:3000/', { waitUntil: 'networkidle0' });
    
    // Click Pickup button on desktop (pick visible button)
    const pickupBtn = await page.evaluateHandle(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      return btns.find(b => b.innerText.includes('Pickup') && b.offsetParent !== null);
    });
    if (pickupBtn) {
      await pickupBtn.click();
      await new Promise(r => setTimeout(r, 300));
    }
    const savedType = await page.evaluate(() => localStorage.getItem('fasoo_order_type'));
    results.push({
      test: 'BUG-003 (Order type saved in localStorage)',
      passed: savedType === 'Pickup',
      details: `localStorage.fasoo_order_type = "${savedType}"`
    });

    // Add items to cart & navigate to /cart
    await page.evaluate(() => {
      localStorage.setItem('fasoo_cart', JSON.stringify([
        { id: 'dish-1', name: 'Signature Wok Noodles', price: 320, quantity: 2, image: '/assets/dish-nori-clean.png' }
      ]));
    });

    await page.goto('http://localhost:3000/cart', { waitUntil: 'networkidle0' });
    const cartText = await page.evaluate(() => document.body.innerText);
    const hasSelfPickupFee = cartText.includes('Self-Pickup Fee') && cartText.includes('FREE');
    const hasPickupOrderBtn = cartText.includes('Confirm & Place Pickup Order');
    results.push({
      test: 'BUG-003 (Self-Pickup Fee FREE in /cart bill details)',
      passed: hasSelfPickupFee,
      details: hasSelfPickupFee ? 'Self-Pickup Fee: FREE confirmed' : 'Did not find Self-Pickup Fee: FREE'
    });
    results.push({
      test: 'BUG-003 (Confirm & Place Pickup Order button)',
      passed: hasPickupOrderBtn,
      details: hasPickupOrderBtn ? 'Button text adapted to Pickup' : 'Standard button text'
    });

    // 4. Test BUG-002: Dining voucher milestone & modal trigger
    console.log('Testing BUG-002: Dining voucher milestone & modal trigger...');
    // Item total is 320 * 2 = 640 >= 600 -> should show voucher banner
    const hasVoucherBanner = cartText.includes('₹300 Dining Voucher Unlocked!');
    results.push({
      test: 'BUG-002 (Milestone banner rendered at >= ₹600)',
      passed: hasVoucherBanner,
      details: hasVoucherBanner ? 'Milestone banner visible' : 'Banner missing'
    });

    // Click "View Details" to open voucher modal
    const viewDetailsBtn = await page.evaluateHandle(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      return btns.find(b => (b.innerText.includes('View Details') || b.innerText.includes('Details')) && b.offsetParent !== null);
    });
    if (viewDetailsBtn) {
      await viewDetailsBtn.click();
      await new Promise(r => setTimeout(r, 400));
    }
    const modalText = await page.evaluate(() => document.body.innerText);
    const hasModal = modalText.includes('Dining Voucher Unlocked!') && modalText.includes('FASOO-DINE-300');
    results.push({
      test: 'BUG-002 (Voucher modal opened with FASOO-DINE-300 code)',
      passed: hasModal,
      details: hasModal ? 'Modal opened and verified' : 'Modal not visible'
    });

    // Close modal
    const gotItBtn = await page.evaluateHandle(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      return btns.find(b => b.innerText.includes('Got It') && b.offsetParent !== null);
    });
    if (gotItBtn) {
      await gotItBtn.click();
      await new Promise(r => setTimeout(r, 300));
    }

    // 5. Test BUG-004: Metadata title on /cart & 404 route
    console.log('Testing BUG-004: Page title and 404 route...');
    const cartTitle = await page.title();
    results.push({
      test: 'BUG-004 (/cart page title metadata)',
      passed: cartTitle.includes('Checkout & Cart'),
      details: `Page title: "${cartTitle}"`
    });

    // Check custom instructions and tip aria-labels
    const instrInput = await page.$('input[aria-label="Cooking instructions or delivery notes"]');
    results.push({
      test: 'Accessibility: Cooking instructions aria-label',
      passed: Boolean(instrInput),
      details: instrInput ? 'aria-label verified' : 'Missing'
    });

    // Open custom tip and check aria-label
    const customTipBtn = await page.evaluateHandle(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      return btns.find(b => b.innerText.trim() === 'Custom' && b.offsetParent !== null);
    });
    if (customTipBtn) {
      await customTipBtn.click();
      await new Promise(r => setTimeout(r, 200));
    }
    const tipInput = await page.$('input[aria-label="Enter tip amount in rupees"]');
    results.push({
      test: 'Accessibility: Custom tip aria-label',
      passed: Boolean(tipInput),
      details: tipInput ? 'aria-label verified' : 'Missing'
    });

    // Place order and check confirmation screen & voucher
    console.log('Placing order to test order confirmation state...');
    const placeOrderBtn = await page.evaluateHandle(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      return btns.find(b => (b.innerText.includes('Confirm & Place Pickup Order') || b.innerText.includes('Confirm & Place Order')) && b.offsetParent !== null);
    });
    if (placeOrderBtn) {
      await placeOrderBtn.click();
      await new Promise(r => setTimeout(r, 500));
    }

    const confText = await page.evaluate(() => document.body.innerText);
    const orderConfirmed = confText.includes('Order Confirmed!') && confText.includes('Self-Pickup (Takeaway)') && confText.includes('₹300 Dining Voucher Unlocked!');
    results.push({
      test: 'Order Confirmed: Pickup mode & Voucher reward',
      passed: orderConfirmed,
      details: orderConfirmed ? 'Order Confirmed screen verified with Pickup mode and Voucher' : 'Confirmation incomplete'
    });

    // Test 404 route
    console.log('Testing 404 fallback page...');
    const resp = await page.goto('http://localhost:3000/invalid-qa-route-test', { waitUntil: 'networkidle0' });
    const notFoundText = await page.evaluate(() => document.body.innerText);
    const notFoundTitle = await page.title();
    const is404 = resp.status() === 404 && 
      notFoundText.toLowerCase().includes('404 error') && 
      notFoundText.toLowerCase().includes('plate is empty') &&
      notFoundTitle.includes('404');
    results.push({
      test: 'BUG-004 (404 Fallback page rendering & status)',
      passed: is404,
      details: `Status: ${resp.status()}, Title: "${notFoundTitle}"`
    });

    // Screenshot evidence
    await page.screenshot({ path: 'qa_evidence/verify_404_page.png' });

    console.log('\n========================================');
    console.log('VERIFICATION RESULTS:');
    console.log('========================================');
    results.forEach(r => {
      console.log(`${r.passed ? '✓ PASS' : '✗ FAIL'}: ${r.test} - ${r.details}`);
    });

    const allPassed = results.every(r => r.passed);
    console.log(`\nOVERALL: ${allPassed ? 'ALL TESTS PASSED (100%)' : 'SOME TESTS FAILED'}`);

  } catch (err) {
    console.error('Test error:', err);
  } finally {
    await browser.close();
  }
}

run();
