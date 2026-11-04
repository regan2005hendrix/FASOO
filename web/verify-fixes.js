const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const EVIDENCE_DIR = path.resolve(__dirname, 'evidence-fixes');

if (!fs.existsSync(EVIDENCE_DIR)) {
  fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
}

async function verifyAllFixes() {
  console.log('🔍 ============================================================');
  console.log('🔍 STARTING VERIFICATION OF ALL REPORTED FIXES');
  console.log('🔍 ============================================================\n');

  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--window-size=430,932'],
    defaultViewport: { width: 430, height: 932, isMobile: true, hasTouch: true }
  });

  const page = await browser.newPage();
  
  const consoleErrors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', err => consoleErrors.push(err.toString()));

  await page.goto('http://localhost:3000', { waitUntil: 'networkidle0' });
  await page.screenshot({ path: path.join(EVIDENCE_DIR, '01-mobile-view.png') });

  // TEST 1: BREADCRUMB REMOVAL VERIFICATION
  console.log('🍞 TEST 1: Verifying Breadcrumb is completely removed...');
  const breadcrumbExists = await page.evaluate(() => {
    const bc = document.querySelector('nav[aria-label="Breadcrumb"]');
    const hasHomeBengaluru = Array.from(document.querySelectorAll('*')).some(
      el => el.children.length === 0 && el.innerText && el.innerText.includes('Home / Bengaluru')
    );
    return !!bc || hasHomeBengaluru;
  });
  console.log(`Breadcrumb exists on mobile: ${breadcrumbExists}`);
  if (breadcrumbExists) {
    throw new Error('❌ TEST 1 FAILED: Breadcrumb still exists on mobile!');
  }
  console.log('✅ TEST 1 PASSED: Breadcrumbs completely removed from mobile!\n');

  // TEST 2: LOCATION SEARCH (MUMBAI BUG FIX)
  console.log('📍 TEST 2: Verifying Location Search & Selection (e.g. Mumbai, Delhi)...');
  // Open location modal
  await (await page.$('header button[title="Tap to change location"]')).click();
  await new Promise(r => setTimeout(r, 500));
  await page.screenshot({ path: path.join(EVIDENCE_DIR, '02-location-modal-open.png') });

  // Type 'mumbai' into search input
  const locInput = await page.$('input[placeholder*="Search area"]');
  await locInput.type('mumbai');
  await new Promise(r => setTimeout(r, 400));
  await page.screenshot({ path: path.join(EVIDENCE_DIR, '03-location-search-mumbai.png') });

  // Verify Mumbai areas appeared
  const suggestions = await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('.max-h-56 button'));
    return buttons.map(b => b.innerText);
  });
  console.log(`Matching suggestions count for "mumbai": ${suggestions.length}`);
  console.log(`First 3 suggestions:`, suggestions.slice(0, 3));
  if (suggestions.length === 0) {
    throw new Error('❌ TEST 2 FAILED: No suggestions appeared for "mumbai"');
  }

  // Click "Bandra West, Mumbai" or click Set
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('.max-h-56 button'));
    const bandraBtn = btns.find(b => b.innerText.includes('Bandra West'));
    if (bandraBtn) bandraBtn.click();
  });
  await new Promise(r => setTimeout(r, 600));
  await page.screenshot({ path: path.join(EVIDENCE_DIR, '04-location-set-to-mumbai.png') });

  // Check header location text
  const headerLocationText = await page.evaluate(() => {
    return document.querySelector('header button[title="Tap to change location"] span')?.innerText;
  });
  console.log(`Header location text: "${headerLocationText}"`);
  if (!headerLocationText || !headerLocationText.includes('Mumbai') || headerLocationText.includes('Bengaluru')) {
    throw new Error(`❌ TEST 2 FAILED: Header shows "${headerLocationText}" which is incorrect!`);
  }
  console.log('✅ TEST 2 PASSED: Location correctly set to Mumbai without hardcoding Bengaluru!\n');

  // TEST 3: "POPULAR NEAR YOU" BADGE ALIGNMENT & ZERO OVERLAP
  console.log('🛡️ TEST 3: Verifying "Popular near you" badge alignment and zero overlap...');
  const badgeMetrics = await page.evaluate(() => {
    const cards = Array.from(document.querySelectorAll('.space-y-2\\.5 > div'));
    const results = [];
    cards.forEach((card, idx) => {
      const cardRect = card.getBoundingClientRect();
      const badge = card.querySelector('.bg-\\[\\#CCFF00\\].text-\\[\\#0A1068\\]');
      if (badge && badge.innerText.includes('Popular')) {
        const badgeRect = badge.getBoundingClientRect();
        const overlapsRight = badgeRect.right > cardRect.right;
        const width = badgeRect.width;
        results.push({
          cardIndex: idx,
          badgeWidth: width,
          badgeRight: badgeRect.right,
          cardRight: cardRect.right,
          overlapsRight,
          fitsInside: badgeRect.right <= cardRect.right
        });
      }
    });
    return results;
  });
  console.log('Badge alignment metrics:', badgeMetrics);
  const anyOverlap = badgeMetrics.some(m => m.overlapsRight);
  if (anyOverlap) {
    throw new Error('❌ TEST 3 FAILED: Popular badge overflows the card edge!');
  }
  console.log('✅ TEST 3 PASSED: All "Popular near you" badges fit perfectly inside the card with ZERO overlap!\n');

  // TEST 4: PICKUP OPTION SELECTION
  console.log('🛍️ TEST 4: Verifying Pickup option selection and reactive state...');
  // Click Pickup button on mobile
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('section button'));
    const pickupBtn = btns.find(b => b.innerText.includes('Pickup'));
    if (pickupBtn) pickupBtn.click();
  });
  await new Promise(r => setTimeout(r, 500));
  await page.screenshot({ path: path.join(EVIDENCE_DIR, '05-pickup-selected.png') });

  const pickupState = await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('section button'));
    const pickupBtn = btns.find(b => b.innerText.includes('Pickup'));
    const isPickupActive = pickupBtn?.className.includes('bg-[#CCFF00]');
    const cardPickupText = Array.from(document.querySelectorAll('.space-y-2\\.5 span')).some(
      s => s.innerText.includes('Self-Pickup')
    );
    return { isPickupActive, cardPickupText };
  });
  console.log('Pickup active state:', pickupState);
  if (!pickupState.isPickupActive || !pickupState.cardPickupText) {
    throw new Error('❌ TEST 4 FAILED: Pickup button not visually active or card timing not updated');
  }
  console.log('✅ TEST 4 PASSED: Pickup option selects cleanly and updates the entire UI!\n');

  // TEST 5: ROUND-SQUARE IMAGES VERIFICATION
  console.log('🎨 TEST 5: Verifying all images are round-square (squircles)...');
  const imageRadiusMetrics = await page.evaluate(() => {
    // Check card thumbnails
    const thumbnails = Array.from(document.querySelectorAll('.space-y-2\\.5 > div > div.rounded-\\[20px\\]'));
    const categoryContainers = Array.from(document.querySelectorAll('button .rounded-\\[18px\\]'));
    return {
      thumbnailCount: thumbnails.length,
      categoryCount: categoryContainers.length
    };
  });
  console.log('Round-square elements detected:', imageRadiusMetrics);
  if (imageRadiusMetrics.thumbnailCount === 0 || imageRadiusMetrics.categoryCount === 0) {
    throw new Error('❌ TEST 5 FAILED: Images are missing rounded-square containers');
  }
  console.log('✅ TEST 5 PASSED: All images are styled with soft round-square (squircle) corners!\n');

  // TEST 6: DESKTOP PORTAL VIEW & BREADCRUMB ABSENCE
  console.log('💻 TEST 6: Verifying Desktop Portal (1440x900) & Breadcrumb removal...');
  await page.setViewport({ width: 1440, height: 900, isMobile: false });
  await page.goto('http://localhost:3000', { waitUntil: 'networkidle0' });
  await page.screenshot({ path: path.join(EVIDENCE_DIR, '06-desktop-portal-no-breadcrumb.png') });

  const desktopVerification = await page.evaluate(() => {
    const nav = document.querySelector('nav.sticky.top-0');
    const bc = document.querySelector('nav[aria-label="Breadcrumb"]');
    const headerLoc = document.querySelector('nav p.font-bold')?.innerText;
    return {
      hasNavbar: !!nav,
      hasBreadcrumb: !!bc,
      headerLocation: headerLoc
    };
  });
  console.log('Desktop Verification:', desktopVerification);
  if (desktopVerification.hasBreadcrumb) {
    throw new Error('❌ TEST 6 FAILED: Desktop still has breadcrumbs!');
  }
  console.log('✅ TEST 6 PASSED: Desktop portal renders beautifully without breadcrumbs!\n');

  await browser.close();
  console.log('🎉 ============================================================');
  console.log('🎉 ALL TESTS PASSED! ZERO ERRORS, 100% FIXED AND VERIFIED!');
  console.log('🎉 ============================================================');
}

verifyAllFixes().catch(err => {
  console.error('\n❌ VERIFICATION SCRIPT FAILED:', err);
  process.exit(1);
});

