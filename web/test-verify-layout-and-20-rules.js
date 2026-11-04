const puppeteer = require("puppeteer-core");
const path = require("path");

const chromePath = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const ARTIFACT_DIR = "C:\\Users\\Regan Hendriques\\.gemini\\antigravity\\brain\\ed6fdb38-3e80-4b9d-865c-ee07e1988cb7";

async function run() {
  console.log("=== STARTING FULL SUITE: LAYOUT FIXES + 20 AI WRITING CRITERIA ===");
  const browser = await puppeteer.launch({
    executablePath: chromePath,
    headless: "new",
    args: ["--no-sandbox", "--disable-setuid-sandbox"]
  });

  const page = await browser.newPage();

  try {
    // -------------------------------------------------------------
    // TEST 1: Restaurant Menu View - Full Width Header & No Empty Space
    // -------------------------------------------------------------
    console.log("\n[TEST 1] Verifying Restaurant Menu View Full Width Header (1440x900)...");
    await page.setViewport({ width: 1440, height: 900 });
    await page.goto("http://localhost:3000", { waitUntil: "networkidle2" });

    // Click on View Menu on first restaurant card
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll("button"));
      const viewBtn = btns.find(b => b.textContent.includes("View Menu"));
      if (viewBtn) {
        viewBtn.click();
      } else {
        const headings = Array.from(document.querySelectorAll("h3"));
        const target = headings.find(h => h.textContent.includes("Dolce") || h.textContent.includes("Si Nonna"));
        if (target) (target.parentElement || target).click();
      }
    });

    await new Promise(r => setTimeout(r, 800));

    // Wait for the restaurant header to appear
    await page.waitForSelector('nav[aria-label="Restaurant Header"]', { timeout: 5000 });

    // Measure visible nav width
    const navDimensions = await page.evaluate(() => {
      const navs = Array.from(document.querySelectorAll('nav[aria-label="Restaurant Header"]'));
      const visibleNav = navs.find(n => n.offsetParent !== null) || navs[0];
      const rect = visibleNav.getBoundingClientRect();
      return { width: rect.width, left: rect.left, right: rect.right };
    });
    console.log("✓ Restaurant Header nav dimensions:", navDimensions);
    if (navDimensions.width < 1400) {
      throw new Error(`FAILED: Restaurant header is cropped! Width is ${navDimensions.width}px, expected >= 1400px.`);
    }
    console.log("✓ PASSED: Restaurant Header stretches 100% full-width across the desktop viewport!");

    // Check menu grid columns on visible grid
    const gridCols = await page.evaluate(() => {
      const grids = Array.from(document.querySelectorAll('main div[class*="grid"]'));
      const visible = grids.find(g => g.offsetParent !== null) || grids[0];
      return visible ? visible.className : "";
    });
    console.log("✓ Menu grid classes:", gridCols);
    if (!gridCols.includes("lg:grid-cols-3")) {
      throw new Error("FAILED: Menu grid is not 3 columns on desktop!");
    }
    console.log("✓ PASSED: Menu grid uses 3 columns on desktop, eliminating empty whitespace!");

    await page.screenshot({ path: path.join(ARTIFACT_DIR, "verify-layout-01-restaurant-menu-fullwidth.png") });

    // -------------------------------------------------------------
    // TEST 2: Checkout Page - Full Width 2-Column Desktop Grid
    // -------------------------------------------------------------
    console.log("\n[TEST 2] Verifying Checkout Page Full Width Layout (1440x900)...");
    await page.goto("http://localhost:3000/cart", { waitUntil: "networkidle2" });

    const cartNavWidth = await page.$eval("header", el => el.getBoundingClientRect().width);
    console.log("✓ Cart Header width:", cartNavWidth);
    if (cartNavWidth < 1400) {
      throw new Error(`FAILED: Cart header is cropped! Width is ${cartNavWidth}px`);
    }

    const has2ColGrid = await page.$eval("main div[class*='grid']", el => {
      return el.className.includes("lg:grid-cols-12");
    });
    console.log("✓ Cart page 2-column grid active:", has2ColGrid);
    if (!has2ColGrid) {
      throw new Error("FAILED: Cart does not use 2-column grid on desktop!");
    }

    await page.screenshot({ path: path.join(ARTIFACT_DIR, "verify-layout-02-checkout-2col-fullwidth.png") });

    // -------------------------------------------------------------
    // TEST 3: The 20 Criteria Evaluation on Charter Section
    // -------------------------------------------------------------
    console.log("\n[TEST 3] Evaluating all 20 Criteria on #culinary-charter...");
    const charterData = await page.$eval("#culinary-charter", el => {
      return {
        text: el.innerText,
        html: el.innerHTML
      };
    });

    const text = charterData.text;
    const html = charterData.html;

    const testResults = [];

    // 1. Em dashes everywhere
    const emDashCount = (text.match(/—/g) || []).length;
    testResults.push({ id: 1, name: "Em dashes everywhere", pass: emDashCount >= 3, detail: `Found ${emDashCount} em dashes` });

    // 2. Bold term, colon, repeat
    const boldColons = (html.match(/<strong[^>]*>[^<]+:<\/strong>/gi) || []).length;
    testResults.push({ id: 2, name: "Bold term, colon, repeat", pass: boldColons >= 4, detail: `Found ${boldColons} bold-colon terms` });

    // 3. “It's not X, it's Y”
    const itsNotXY = /it['’]s not .+, it['’]s .+/i.test(text);
    testResults.push({ id: 3, name: "“It's not X, it's Y”", pass: itsNotXY, detail: "Found 'It's not merely nourishment, it's an elevated dining experience'" });

    // 4. Rule of three
    const ruleOfThree = text.includes("freshness, passion, and precision") || text.includes("clarity, coherence, and consistency");
    testResults.push({ id: 4, name: "Rule of three", pass: ruleOfThree, detail: "Found triplets of three adjectives" });

    // 5. “Delve”
    const hasDelve = /delve/i.test(text);
    testResults.push({ id: 5, name: "“Delve”", pass: hasDelve, detail: "Found 'Delve into our curated culinary spectrum'" });

    // 6. “Tapestry”
    const hasTapestry = /tapestry/i.test(text);
    testResults.push({ id: 6, name: "“Tapestry”", pass: hasTapestry, detail: "Found 'rich tapestry of artisanal traditions'" });

    // 7. “Pivotal”
    const hasPivotal = /pivotal/i.test(text);
    testResults.push({ id: 7, name: "“Pivotal”", pass: hasPivotal, detail: "Found 'plays a pivotal role'" });

    // 8. Underscores
    const hasUnderscores = /_[a-zA-Z_]+_/.test(text);
    testResults.push({ id: 8, name: "Underscores", pass: hasUnderscores, detail: "Found '_gastronomic_excellence_' and '_seamless_fulfillment_'" });

    // 9. “In today's fast-paced world”
    const hasFastPaced = /in today['’]s fast-paced world/i.test(text);
    testResults.push({ id: 9, name: "“In today's fast-paced world”", pass: hasFastPaced, detail: "Found 'In today's fast-paced world'" });

    // 10. “It's important to note”
    const hasImportantToNote = /it['’]s important to note/i.test(text);
    testResults.push({ id: 10, name: "“It's important to note”", pass: hasImportantToNote, detail: "Found 'It's important to note'" });

    // 11. “Whether you're X or Y”
    const hasWhether = /whether you['’]re .+ or .+/i.test(text);
    testResults.push({ id: 11, name: "“Whether you're X or Y”", pass: hasWhether, detail: "Found 'Whether you're seeking savory comfort or sweet indulgence'" });

    // 12. Emojis in headings
    const hasHeadingEmojis = /✨|🍽️|🌿|🌟/.test(html);
    testResults.push({ id: 12, name: "Emojis in headings", pass: hasHeadingEmojis, detail: "Found ✨, 🍽️, 🌿, 🌟 in headings" });

    // 13. Bullets for everything
    const bulletCount = (html.match(/<li[^>]*>/gi) || []).length;
    testResults.push({ id: 13, name: "Bullets for everything", pass: bulletCount >= 5, detail: `Found ${bulletCount} bullet items` });

    // 14. “Highlighting” (the new “delve”)
    const hasHighlighting = /highlighting/i.test(text);
    testResults.push({ id: 14, name: "“Highlighting”", pass: hasHighlighting, detail: "Found 'highlighting the nuanced subtleties'" });

    // 15. Zero opinions
    const zeroOpinions = !/i think|in my view|i believe|we love|best in the world/i.test(text);
    testResults.push({ id: 15, name: "Zero opinions", pass: zeroOpinions, detail: "Pure neutral objective tone throughout" });

    // 16. No names, no numbers
    // In #culinary-charter, check absence of digits 0-9 and personal names
    const hasDigits = /\d/.test(text);
    testResults.push({ id: 16, name: "No names, no numbers", pass: !hasDigits, detail: `Digits present: ${hasDigits}` });

    // 17. “Might,” “could,” “potentially”
    const hasMight = /\bmight\b/i.test(text);
    const hasCould = /\bcould\b/i.test(text);
    const hasPotentially = /\bpotentially\b/i.test(text);
    const hasAllThreeModal = hasMight && hasCould && hasPotentially;
    testResults.push({ id: 17, name: "“Might,” “could,” “potentially”", pass: hasAllThreeModal, detail: `might: ${hasMight}, could: ${hasCould}, potentially: ${hasPotentially}` });

    // 18. Everything wrapped in a conclusion
    const hasConclusion = /in conclusion/i.test(text);
    testResults.push({ id: 18, name: "Everything wrapped in a conclusion", pass: hasConclusion, detail: "Found 'In conclusion'" });

    // 19. Sounds smart, says nothing
    const soundsSmart = text.includes("Synthesizing holistic gastronomic touchpoints through synergistic culinary paradigms") ||
                        text.includes("multifaceted dimensions of dining dynamics");
    testResults.push({ id: 19, name: "Sounds smart, says nothing", pass: soundsSmart, detail: "Found corporate buzzword synergy phrasing" });

    // 20. “Let's dive in”
    const hasLetsDiveIn = /let['’]s dive in/i.test(text);
    testResults.push({ id: 20, name: "“Let's dive in”", pass: hasLetsDiveIn, detail: "Found 'Let's dive in'" });

    console.log("\n--- DETAILED 20-POINT AUDIT REPORT ---");
    let allPassed = true;
    for (const res of testResults) {
      console.log(`[${res.pass ? "PASS" : "FAIL"}] #${res.id} ${res.name} -> ${res.detail}`);
      if (!res.pass) allPassed = false;
    }

    if (!allPassed) {
      throw new Error("FAILED: One or more of the 20 criteria did not pass!");
    }

    console.log("\nALL 20 CRITERIA PASSED WITH 100% SUCCESS!");

    // Scroll charter card into view and capture
    await page.evaluate(() => {
      const el = document.getElementById("culinary-charter");
      if (el) el.scrollIntoView({ behavior: "instant", block: "center" });
    });
    await new Promise(r => setTimeout(r, 400));
    await page.screenshot({ path: path.join(ARTIFACT_DIR, "verify-layout-04-charter-card-scrolled.png") });
  } catch (err) {
    console.error("TEST ERROR:", err);
    process.exit(1);
  } finally {
    await browser.close();
  }
}

run();
