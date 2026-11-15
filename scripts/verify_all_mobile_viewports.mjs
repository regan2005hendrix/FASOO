import fs from "fs";
import { createClient } from "@supabase/supabase-js";
import { chromium } from "playwright";

const env = {};
fs.readFileSync(".env.local", "utf8")
  .split("\n")
  .forEach((line) => {
    const [k, ...v] = line.trim().split("=");
    if (k && !k.startsWith("#")) {
      env[k.trim()] = v.join("=").trim().replace(/^['"]|['"]$/g, "");
    }
  });

const testEmail = "mobileqa_test2026@gmail.com";
const testPassword = "MobileQATestPassword@123";

const anonClient = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
const { data: authData, error: signInErr } = await anonClient.auth.signInWithPassword({
  email: testEmail,
  password: testPassword,
});
if (signInErr) throw signInErr;
const session = authData.session;
const base64Session = Buffer.from(JSON.stringify(session)).toString("base64");
const cookieValue = `base64-${base64Session}`;

const viewports = [
  { name: "Mobile_320px", width: 320, height: 650 },
  { name: "Mobile_344px", width: 344, height: 700 },
  { name: "Mobile_360px", width: 360, height: 800 },
  { name: "Mobile_375px", width: 375, height: 667 },
  { name: "Mobile_390px", width: 390, height: 844 },
  { name: "Mobile_393px", width: 393, height: 852 },
  { name: "Mobile_412px", width: 412, height: 915 },
  { name: "Mobile_430px", width: 430, height: 932 },
  { name: "Mobile_480px", width: 480, height: 800 },
  { name: "Tablet_768px", width: 768, height: 1024 },
  { name: "Desktop_1024px", width: 1024, height: 768 },
  { name: "Desktop_1280px", width: 1280, height: 800 },
  { name: "Desktop_1440px", width: 1440, height: 900 },
];

const browser = await chromium.launch({ headless: true });
const auditResults = [];

console.log("===============================================================================");
console.log("FASOO MOBILE RESPONSIVENESS & ZERO-HORIZONTAL-DRIFT VERIFICATION SUITE");
console.log("===============================================================================");

for (const vp of viewports) {
  const context = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    isMobile: vp.width < 768,
    hasTouch: vp.width < 768,
    userAgent: vp.width < 768
      ? "Mozilla/5.0 (Linux; Android 13; SM-G991B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/116.0.0.0 Mobile Safari/537.36"
      : "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/116.0.0.0 Safari/537.36",
  });

  await context.addCookies([
    {
      name: `sb-trtapfwydcikmkbclyfh-auth-token`,
      value: cookieValue,
      domain: "localhost",
      path: "/",
      httpOnly: false,
      secure: false,
      sameSite: "Lax",
    },
  ]);

  const page = await context.newPage();
  await page.goto("http://localhost:3000/profile", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1000);

  // Switch to Order History tab
  const orderTab = page.locator("button:has-text('Order History')");
  await orderTab.click();
  await page.waitForTimeout(500);

  const check = await page.evaluate(() => {
    const winWidth = window.innerWidth;
    const scrollX = window.scrollX;
    const docScrollWidth = document.documentElement.scrollWidth;
    const bodyScrollWidth = document.body.scrollWidth;

    // Check header back button
    const backBtn = document.querySelector("header a[title='Return to Menu']");
    const backBtnRect = backBtn ? backBtn.getBoundingClientRect() : null;

    // Check heading
    const heading = document.querySelector("h3");
    const headingText = heading ? heading.innerText : "";
    const headingRect = heading ? heading.getBoundingClientRect() : null;

    // Check Order cards
    const cards = Array.from(document.querySelectorAll("div.bg-white.rounded-\\[20px\\]")).map((card) => {
      const rect = card.getBoundingClientRect();
      const orderNumEl = card.querySelector(".font-mono");
      const destEl = card.querySelector(".break-words span.font-medium");
      const trackBtn = card.querySelector("button:has-text('Track Live Order')");
      const reorderBtn = card.querySelector("a:has-text('Reorder')");

      return {
        orderNumber: orderNumEl ? orderNumEl.innerText : "",
        cardLeft: Math.round(rect.left),
        cardRight: Math.round(rect.right),
        cardWidth: Math.round(rect.width),
        fitsViewport: rect.left >= 0 && rect.right <= winWidth + 1,
        destinationText: destEl ? destEl.innerText : "",
        trackBtnWidth: trackBtn ? Math.round(trackBtn.getBoundingClientRect().width) : 0,
        reorderBtnWidth: reorderBtn ? Math.round(reorderBtn.getBoundingClientRect().width) : 0,
      };
    });

    // Check any element overflowing beyond viewport
    const overflowing = [];
    document.querySelectorAll("header, main, section, div, button, p, h1, h2, h3").forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.right > winWidth + 1 || r.left < -1) {
        overflowing.push({
          tag: el.tagName,
          left: Math.round(r.left),
          right: Math.round(r.right),
          width: Math.round(r.width),
          class: (el.className || "").toString().slice(0, 50),
        });
      }
    });

    return {
      winWidth,
      scrollX,
      docScrollWidth,
      bodyScrollWidth,
      backBtnLeft: backBtnRect ? Math.round(backBtnRect.left) : null,
      headingText,
      headingLeft: headingRect ? Math.round(headingRect.left) : null,
      cards,
      overflowingCount: overflowing.length,
      overflowing: overflowing.slice(0, 5),
    };
  });

  const passed =
    check.scrollX === 0 &&
    check.docScrollWidth <= vp.width &&
    check.backBtnLeft !== null &&
    check.backBtnLeft >= 0 &&
    check.headingLeft !== null &&
    check.headingLeft >= 0 &&
    check.cards.every((c) => c.fitsViewport) &&
    check.overflowingCount === 0;

  console.log(`[${vp.name}] (${vp.width}x${vp.height}):`);
  console.log(`   scrollX: ${check.scrollX} | docScrollWidth: ${check.docScrollWidth} | winWidth: ${check.winWidth}`);
  console.log(`   Back button X: ${check.backBtnLeft}px (Visible & Not Cropped: ${check.backBtnLeft >= 0 ? "YES ✓" : "NO ❌"})`);
  console.log(`   Heading: "${check.headingText}" at X=${check.headingLeft}px (Not Cropped: ${check.headingLeft >= 0 ? "YES ✓" : "NO ❌"})`);
  console.log(`   Order Cards: ${check.cards.length} cards, All Fit: ${check.cards.every(c => c.fitsViewport) ? "YES ✓" : "NO ❌"}`);
  if (check.cards.length > 0) {
    console.log(`     -> Card 1: left=${check.cards[0].cardLeft}px right=${check.cards[0].cardRight}px width=${check.cards[0].cardWidth}px`);
    console.log(`     -> Card 1 Address: "${check.cards[0].destinationText}"`);
  }
  console.log(`   Overflow Count: ${check.overflowingCount} -> VERDICT: ${passed ? "PASSED PERFECTLY ✓" : "FAILED ❌"}\n`);

  await page.screenshot({ path: `qa_evidence/verified_${vp.name}_orders.png` });

  auditResults.push({
    viewport: vp.name,
    width: vp.width,
    height: vp.height,
    passed,
    ...check,
  });

  await context.close();
}

await browser.close();

fs.writeFileSync("qa_evidence/verified_viewport_audit_results.json", JSON.stringify(auditResults, null, 2));
console.log("All viewport screenshots saved to qa_evidence/verified_*.png");
