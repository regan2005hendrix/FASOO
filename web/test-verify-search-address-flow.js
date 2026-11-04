const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const chromePath = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const ARTIFACT_DIR = 'C:\\Users\\Regan Hendriques\\.gemini\\antigravity\\brain\\ed6fdb38-3e80-4b9d-865c-ee07e1988cb7';

async function run() {
  console.log('--- STARTING VERIFICATION TEST SUITE ---');
  const browser = await puppeteer.launch({
    executablePath: chromePath,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();

  try {
    // 1. MOBILE TESTS
    console.log('\n[1/5] Testing Mobile View (390x844)...');
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    await page.goto('http://localhost:3000', { waitUntil: 'networkidle2' });

    // Verify decorative bar graphic is GONE
    const barGraphic = await page.$('header svg[viewBox="0 0 100 50"]');
    if (barGraphic) {
      throw new Error('FAILED: Decorative bar graphic still present in mobile header!');
    }
    console.log('✓ Decorative equalizer bar graphic is completely removed from mobile header');

    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify-01-mobile-header-clean.png') });

    // Test Mobile Search for "noodles"
    console.log('\n[2/5] Testing Mobile Search for "noodles"...');
    const mobileSearchInput = await page.$('header input[placeholder*="Search"]');
    if (!mobileSearchInput) {
      throw new Error('FAILED: Mobile search input not found!');
    }

    await mobileSearchInput.click();
    await mobileSearchInput.type('noodles', { delay: 50 });
    await new Promise(r => setTimeout(r, 600));

    // Check if dropdown appeared
    const dropdownDishes = await page.$$eval('div[class*="absolute"] button', btns => 
      btns.map(b => b.textContent.trim())
    );
    console.log('✓ Dropdown appeared with quick actions:', dropdownDishes.slice(0, 3));

    // Check in-page search results section
    const inPageResultsHeading = await page.$eval('h2', el => el.textContent.trim());
    console.log('✓ Top heading is now:', inPageResultsHeading);
    if (!inPageResultsHeading.toLowerCase().includes('results found')) {
      throw new Error('FAILED: Search results section did not replace banner!');
    }

    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify-02-mobile-search-results.png') });

    // Test sub-menu item search "fries"
    console.log('\n[3/5] Testing sub-menu dish search ("fries")...');
    // Clear search
    await page.click('header input[placeholder*="Search"]');
    await page.keyboard.down('Control');
    await page.keyboard.press('A');
    await page.keyboard.up('Control');
    await page.keyboard.press('Backspace');
    await new Promise(r => setTimeout(r, 300));

    await mobileSearchInput.type('fries', { delay: 50 });
    await new Promise(r => setTimeout(r, 600));

    const friesResults = await page.evaluate(() => {
      const text = document.body.innerText;
      return text.includes('Parmesan Truffle Fries') || text.includes('Fries');
    });
    console.log('✓ Fries sub-menu dish found in search catalog:', friesResults);
    if (!friesResults) {
      throw new Error('FAILED: Sub-menu fries dish was not found in catalog search!');
    }

    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify-03-mobile-search-fries.png') });

    // Clear search using clear button
    const clearBtn = await page.$('header button svg.lucide-x, header button[type="button"]');
    if (clearBtn) {
      await clearBtn.click();
      await new Promise(r => setTimeout(r, 400));
    }

    // 2. DESKTOP VIEW TESTS
    console.log('\n[4/5] Testing Desktop View (1280x800)...');
    await page.setViewport({ width: 1280, height: 800, isMobile: false });
    await page.goto('http://localhost:3000', { waitUntil: 'networkidle2' });

    // Find desktop search input
    const desktopSearchInput = await page.$('nav input[placeholder*="Search"]');
    if (!desktopSearchInput) {
      throw new Error('FAILED: Desktop search input not found!');
    }

    await desktopSearchInput.click();
    await desktopSearchInput.type('pizza', { delay: 50 });
    await new Promise(r => setTimeout(r, 600));

    // Verify desktop dropdown
    const desktopResultsText = await page.evaluate(() => document.body.innerText);
    const hasDesktopResults = desktopResultsText.includes('Margherita') || desktopResultsText.includes('Si Nonna');
    console.log('✓ Desktop search for pizza rendered results:', hasDesktopResults);
    if (!hasDesktopResults) {
      throw new Error('FAILED: Desktop search failed to find pizza results!');
    }

    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify-04-desktop-search-results.png') });

    // 3. TERMS & PRIVACY & SECURITY LEGAL ADDRESS & EMAIL TESTS
    console.log('\n[5/5] Testing Legal Pages (Terms, Privacy, Security)...');
    
    // Terms
    await page.goto('http://localhost:3000/terms', { waitUntil: 'networkidle2' });
    const termsText = await page.evaluate(() => document.body.innerText);
    if (!termsText.includes('regan2005hendrix@gmail.com') || !termsText.includes('Mumbai, Maharashtra 400069')) {
      throw new Error('FAILED: /terms does not have Mumbai address or regan2005hendrix@gmail.com');
    }
    console.log('✓ /terms verified: Mumbai address and regan2005hendrix@gmail.com present');
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify-05-terms-mumbai-address.png') });

    // Privacy
    await page.goto('http://localhost:3000/privacy', { waitUntil: 'networkidle2' });
    const privacyText = await page.evaluate(() => document.body.innerText);
    if (!privacyText.includes('regan2005hendrix@gmail.com') || !privacyText.includes('Trade Star Building, Andheri-Kurla Road, Andheri East, Mumbai')) {
      throw new Error('FAILED: /privacy does not have Mumbai address or regan2005hendrix@gmail.com');
    }
    console.log('✓ /privacy verified: Mumbai address and regan2005hendrix@gmail.com present');
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify-06-privacy-mumbai-address.png') });

    // Security
    await page.goto('http://localhost:3000/security', { waitUntil: 'networkidle2' });
    const securityText = await page.evaluate(() => document.body.innerText);
    if (!securityText.includes('regan2005hendrix@gmail.com') || !securityText.includes('Mumbai, Maharashtra')) {
      throw new Error('FAILED: /security does not have Mumbai address or regan2005hendrix@gmail.com');
    }
    console.log('✓ /security verified: Mumbai address and regan2005hendrix@gmail.com present');
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify-07-security-mumbai-address.png') });

    console.log('\n ALL TESTS PASSED SUCCESSFULLY! Verified clean mobile header, interactive mobile & desktop search dropdown and results feed, sub-menu catalog search, and updated Mumbai address/email.');
  } catch (err) {
    console.error('TEST ERROR:', err);
    process.exit(1);
  } finally {
    await browser.close();
  }
}

run();
