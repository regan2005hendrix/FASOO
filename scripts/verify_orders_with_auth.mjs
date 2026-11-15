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
const baseUrl = process.env.BASE_URL || "http://localhost:3000";

const anonClient = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
const { data: authData } = await anonClient.auth.signInWithPassword({
  email: testEmail,
  password: testPassword,
});
const session = authData.session;
const base64Session = Buffer.from(JSON.stringify(session)).toString("base64");
const cookieValue = `base64-${base64Session}`;

const viewports = [
  { name: "320px (Narrow Mobile)", width: 320, height: 650 },
  { name: "360px (Galaxy S20/User Phone)", width: 360, height: 800 },
  { name: "375px (iPhone SE)", width: 375, height: 667 },
  { name: "390px (iPhone 14/15)", width: 390, height: 844 },
  { name: "412px (Pixel 7/Galaxy S22)", width: 412, height: 915 },
  { name: "768px (Tablet)", width: 768, height: 1024 },
  { name: "1280px (Desktop)", width: 1280, height: 800 },
];

const browser = await chromium.launch({ headless: true });

console.log("==========================================================================");
console.log("EXACT USER-SCENARIO VERIFICATION: ORDER HISTORY CARDS & REAL-TIME TRACKING");
console.log("==========================================================================");

for (const vp of viewports) {
  const context = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    isMobile: vp.width < 768,
    hasTouch: vp.width < 768,
    userAgent: "Mozilla/5.0 (Linux; Android 13; SM-G991B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/116.0.0.0 Mobile Safari/537.36",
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
  await page.goto(`${baseUrl}/profile`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1000);

  // Switch to Order History
  const orderHistoryTab = page.getByRole("button", { name: /Order History/ });
  await orderHistoryTab.scrollIntoViewIfNeeded();
  await orderHistoryTab.click();
  await page.waitForSelector("text=#FAS00-952802", { timeout: 8000 });

  const metrics = await page.evaluate(() => {
    const winWidth = window.innerWidth;
    const scrollX = window.scrollX;
    const docScrollWidth = document.documentElement.scrollWidth;

    const backBtn = document.querySelector("header a[title='Return to Menu']");
    const backBtnRect = backBtn ? backBtn.getBoundingClientRect() : null;

    const heading = document.querySelector("h3");
    const headingRect = heading ? heading.getBoundingClientRect() : null;

    const cards = Array.from(document.querySelectorAll("div.bg-white")).filter(el =>
      el.innerText.includes("#FAS00")
    ).map(card => {
      const rect = card.getBoundingClientRect();
      const destSpan = card.querySelector(".break-words span.leading-relaxed") || card.querySelector("span[title]");
      const trackBtn = Array.from(card.querySelectorAll("button")).find((button) =>
        button.textContent?.includes("Track Live Order")
      );
      const reorderBtn = Array.from(card.querySelectorAll("a")).find((link) =>
        link.textContent?.includes("Reorder")
      );

      return {
        left: Math.round(rect.left),
        right: Math.round(rect.right),
        width: Math.round(rect.width),
        fits: rect.left >= 0 && rect.right <= winWidth + 1,
        addressText: destSpan ? destSpan.innerText : "",
        trackBtn: trackBtn ? { width: Math.round(trackBtn.getBoundingClientRect().width), height: Math.round(trackBtn.getBoundingClientRect().height) } : null,
        reorderBtn: reorderBtn ? { width: Math.round(reorderBtn.getBoundingClientRect().width), height: Math.round(reorderBtn.getBoundingClientRect().height) } : null,
      };
    });

    return {
      winWidth,
      scrollX,
      docScrollWidth,
      backBtnLeft: backBtnRect ? Math.round(backBtnRect.left) : null,
      headingText: heading ? heading.innerText : "",
      headingLeft: headingRect ? Math.round(headingRect.left) : null,
      cards,
    };
  });

  console.log(`\n[VIEWPORT: ${vp.name}]`);
  console.log(`   Window: ${metrics.winWidth}px | scrollX: ${metrics.scrollX}px | docScrollWidth: ${metrics.docScrollWidth}px`);
  console.log(`   Back Button: X=${metrics.backBtnLeft}px (Zero crop: ${metrics.backBtnLeft >= 0 ? "YES ✓" : "NO ❌"})`);
  console.log(`   Heading: "${metrics.headingText}" at X=${metrics.headingLeft}px (Zero crop: ${metrics.headingLeft >= 0 ? "YES ✓" : "NO ❌"})`);
  console.log(`   Found ${metrics.cards.length} Order History Cards:`);
  metrics.cards.forEach((c, idx) => {
    console.log(`     -> Card ${idx + 1}: width=${c.width}px left=${c.left}px right=${c.right}px fits=${c.fits ? "YES ✓" : "NO ❌"}`);
    console.log(`        Address: "${c.addressText}"`);
    console.log(`        Track Button: ${c.trackBtn?.width}x${c.trackBtn?.height}px | Reorder Button: ${c.reorderBtn?.width}x${c.reorderBtn?.height}px`);
  });

  await page.screenshot({ path: `qa_evidence/final_verified_${vp.width}.png`, fullPage: false });
  await context.close();
}

await browser.close();
console.log("\nAll visual screenshots saved to qa_evidence/final_verified_*.png");
