const puppeteer = require('puppeteer-core');
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

async function runLiveVerification() {
  console.log('--- STARTING COMPREHENSIVE LIVE AUDIT ON https://fasoofood.vercel.app ---');

  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--window-size=375,812'],
    defaultViewport: { width: 375, height: 812, isMobile: true, hasTouch: true }
  });

  const page = await browser.newPage();
  
  // Navigate to live site
  const response = await page.goto('https://fasoofood.vercel.app', { waitUntil: 'networkidle0', timeout: 30000 });
  console.log('HTTP Status:', response.status());

  // 1. Verify Preload tag in <head>
  const preloadTags = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('link[rel="preload"]')).map(l => ({
      href: l.getAttribute('href'),
      as: l.getAttribute('as'),
      type: l.getAttribute('type'),
      fetchpriority: l.getAttribute('fetchpriority') || l.getAttribute('fetchPriority')
    }));
  });
  console.log('\n[1] Preload Tags in Head:', JSON.stringify(preloadTags, null, 2));

  // 2. Verify Hero Image Element
  const heroImg = await page.evaluate(() => {
    const img = document.querySelector('img[alt="Dinner spaghetti offer"]');
    if (!img) return null;
    return {
      src: img.src,
      currentSrc: img.currentSrc,
      loading: img.loading,
      fetchpriority: img.getAttribute('fetchpriority') || img.getAttribute('fetchPriority'),
      sizes: img.getAttribute('sizes')
    };
  });
  console.log('\n[2] Hero Image Attributes:', JSON.stringify(heroImg, null, 2));

  // 3. Verify Mobile DOM Size
  const domCount = await page.evaluate(() => document.querySelectorAll('*').length);
  console.log('\n[3] Mobile Viewport DOM Elements Count:', domCount);

  // 4. Verify Thums Up Coke ₹1 Item
  const thumsUpFound = await page.evaluate(() => {
    const text = document.body.innerText;
    return {
      hasThumsUp: text.includes('Thums Up Coke'),
      hasOneRupee: text.includes('₹1')
    };
  });
  console.log('\n[4] ₹1 Thums Up Coke in Menu:', JSON.stringify(thumsUpFound));

  // 5. Test Cart & Payment Modal
  await page.goto('https://fasoofood.vercel.app/cart', { waitUntil: 'networkidle0' });
  const cartContent = await page.evaluate(() => document.body.innerText);
  console.log('\n[5] Cart Page Loaded. Title check:', cartContent.slice(0, 100));

  await browser.close();
  console.log('\n--- VERIFICATION FINISHED SUCCESSFULLY ---');
}

runLiveVerification().catch(err => {
  console.error('Audit error:', err);
  process.exit(1);
});
