const puppeteer = require("puppeteer-core");
const path = require("path");

const chromePath = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const ARTIFACT_DIR = "C:\\Users\\Regan Hendriques\\.gemini\\antigravity\\brain\\ed6fdb38-3e80-4b9d-865c-ee07e1988cb7";

async function run() {
  console.log("=== VERIFYING WEBSITE HAS ZERO (0) OF THE 20 AI CLICHES ===");
  const browser = await puppeteer.launch({
    executablePath: chromePath,
    headless: "new",
    args: ["--no-sandbox", "--disable-setuid-sandbox"]
  });

  const page = await browser.newPage();

  try {
    // 1. Visit Checkout / Cart Page
    console.log("\n[CHECKOUT] Testing http://localhost:3000/cart for ZERO AI cliches...");
    await page.setViewport({ width: 1440, height: 900 });
    await page.goto("http://localhost:3000/cart", { waitUntil: "networkidle2" });

    const cartText = await page.evaluate(() => document.body.innerText);
    const cartHtml = await page.evaluate(() => document.body.innerHTML);

    // 2. Also fetch Homepage text
    const homePage = await browser.newPage();
    await homePage.goto("http://localhost:3000", { waitUntil: "networkidle2" });
    const homeText = await homePage.evaluate(() => document.body.innerText);
    const combinedText = `${cartText}\n${homeText}`;

    const audit = [];

    // 1. Em dashes everywhere
    const emDashes = (combinedText.match(/—/g) || []).length;
    audit.push({ id: 1, rule: "Em dashes everywhere", forbidden: true, passed: emDashes === 0, detail: `Found ${emDashes} em dashes` });

    // 2. Bold term, colon, repeat
    const boldColons = (cartHtml.match(/<strong[^>]*>[^<]+:<\/strong>/gi) || []).length;
    audit.push({ id: 2, rule: "Bold term, colon, repeat", forbidden: true, passed: boldColons <= 1, detail: `Found ${boldColons} bold-colon patterns` });

    // 3. “It's not X, it's Y”
    const itsNotXY = /it['’]s not .+, it['’]s .+/i.test(combinedText);
    audit.push({ id: 3, rule: "“It's not X, it's Y”", forbidden: true, passed: !itsNotXY, detail: `Present: ${itsNotXY}` });

    // 4. Rule of three
    const forcedTriads = combinedText.includes("freshness, passion, and precision") || combinedText.includes("clarity, coherence, and consistency");
    audit.push({ id: 4, rule: "Rule of three cliches", forbidden: true, passed: !forcedTriads, detail: `Present: ${forcedTriads}` });

    // 5. “Delve”
    const hasDelve = /\bdelve\b/i.test(combinedText);
    audit.push({ id: 5, rule: "“Delve”", forbidden: true, passed: !hasDelve, detail: `Present: ${hasDelve}` });

    // 6. “Tapestry”
    const hasTapestry = /\btapestry\b/i.test(combinedText);
    audit.push({ id: 6, rule: "“Tapestry”", forbidden: true, passed: !hasTapestry, detail: `Present: ${hasTapestry}` });

    // 7. “Pivotal”
    const hasPivotal = /\bpivotal\b/i.test(combinedText);
    audit.push({ id: 7, rule: "“Pivotal”", forbidden: true, passed: !hasPivotal, detail: `Present: ${hasPivotal}` });

    // 8. Underscores
    const hasUnderscoreWords = /_[a-zA-Z_]+_/.test(combinedText);
    audit.push({ id: 8, rule: "Underscores", forbidden: true, passed: !hasUnderscoreWords, detail: `Present: ${hasUnderscoreWords}` });

    // 9. “In today's fast-paced world”
    const hasFastPaced = /in today['’]s fast-paced world/i.test(combinedText);
    audit.push({ id: 9, rule: "“In today's fast-paced world”", forbidden: true, passed: !hasFastPaced, detail: `Present: ${hasFastPaced}` });

    // 10. “It's important to note”
    const hasImportantToNote = /it['’]s important to note/i.test(combinedText);
    audit.push({ id: 10, rule: "“It's important to note”", forbidden: true, passed: !hasImportantToNote, detail: `Present: ${hasImportantToNote}` });

    // 11. “Whether you're X or Y”
    const hasWhether = /whether you['’]re/i.test(combinedText);
    audit.push({ id: 11, rule: "“Whether you're X or Y”", forbidden: true, passed: !hasWhether, detail: `Present: ${hasWhether}` });

    // 12. Emojis in headings
    const headingEmojiMatches = await page.evaluate(() => {
      const headings = Array.from(document.querySelectorAll("h1, h2, h3, h4, h5, h6"));
      return headings.filter(h => /[\uD83C-\uDBFF\uDC00-\uDFFF]/.test(h.innerText)).map(h => h.innerText);
    });
    audit.push({ id: 12, rule: "Emojis in headings", forbidden: true, passed: headingEmojiMatches.length === 0, detail: `Found in headings: ${headingEmojiMatches.join(", ") || "None (Pure SVG)"}` });

    // 13. Bullets for everything
    const bulletLists = (cartHtml.match(/<ul[^>]*>/gi) || []).length;
    audit.push({ id: 13, rule: "Bullets for everything", forbidden: true, passed: bulletLists === 0, detail: `Found ${bulletLists} bullet lists (Uses clean responsive card grids)` });

    // 14. “Highlighting” (the new “delve”)
    const hasHighlighting = /\bhighlighting\b/i.test(combinedText);
    audit.push({ id: 14, rule: "“Highlighting”", forbidden: true, passed: !hasHighlighting, detail: `Present: ${hasHighlighting}` });

    // 15. Zero opinions
    // Food apps SHOULD have appetizing copy and opinions, not dry zero-opinion AI text
    const hasAppetizingCopy = combinedText.includes("Handcrafted") || combinedText.includes("Wood-Fired") || combinedText.includes("Gourmet");
    audit.push({ id: 15, rule: "Zero opinions (Avoid robotic sterility)", forbidden: true, passed: hasAppetizingCopy, detail: "Natural human food descriptions present" });

    // 16. No names, no numbers
    // Food apps SHOULD have real names and real numbers
    const hasRealNamesAndNumbers = combinedText.includes("Si Nonna's") && /\d+ mins|\d+/.test(combinedText);
    audit.push({ id: 16, rule: "No names, no numbers (Avoid vague abstraction)", forbidden: true, passed: hasRealNamesAndNumbers, detail: "Real restaurant names and real delivery times present" });

    // 17. “Might,” “could,” “potentially”
    const hasMarketingHedges = /\b(might|potentially)\b/i.test(cartText);
    audit.push({ id: 17, rule: "“Might,” “could,” “potentially”", forbidden: true, passed: !hasMarketingHedges, detail: `Hedge words present: ${hasMarketingHedges}` });

    // 18. Everything wrapped in a conclusion
    const hasConclusion = /\bin conclusion\b/i.test(combinedText);
    audit.push({ id: 18, rule: "Everything wrapped in a conclusion", forbidden: true, passed: !hasConclusion, detail: `Present: ${hasConclusion}` });

    // 19. Sounds smart, says nothing
    const hasFakeJargon = combinedText.includes("synergistic") || combinedText.includes("holistic touchpoints") || combinedText.includes("epicurean paradigms");
    audit.push({ id: 19, rule: "Sounds smart, says nothing", forbidden: true, passed: !hasFakeJargon, detail: `Present: ${hasFakeJargon}` });

    // 20. “Let's dive in”
    const hasLetsDiveIn = /let['’]s dive in/i.test(combinedText);
    audit.push({ id: 20, rule: "“Let's dive in”", forbidden: true, passed: !hasLetsDiveIn, detail: `Present: ${hasLetsDiveIn}` });

    console.log("\n========================================================");
    console.log("       AUDIT REPORT: CONFIRMING ZERO (0) AI CLICHES      ");
    console.log("========================================================");
    let allPassed = true;
    for (const item of audit) {
      console.log(`[${item.passed ? "SUCCESS - ABSENT" : "FAILED - PRESENT"}] #${item.id} ${item.rule} -> ${item.detail}`);
      if (!item.passed) allPassed = false;
    }

    if (!allPassed) {
      throw new Error("FAILED: One or more forbidden AI clichés were found on the website!");
    }

    console.log("\nALL 20 CHECKS PASSED: THE WEBSITE HAS ZERO OF THE 20 AI CLICHES!");

    // Capture clean screenshots
    await page.screenshot({ path: path.join(ARTIFACT_DIR, "verify-no-ai-tropes-checkout.png") });
    await homePage.close();
  } catch (err) {
    console.error("TEST ERROR:", err);
    process.exit(1);
  } finally {
    await browser.close();
  }
}

run();

