import fs from "fs";
import { createClient } from "@supabase/supabase-js";
import { chromium, devices } from "playwright";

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
const { data: authData } = await anonClient.auth.signInWithPassword({
  email: testEmail,
  password: testPassword,
});
const session = authData.session;
const base64Session = Buffer.from(JSON.stringify(session)).toString("base64");
const cookieValue = `base64-${base64Session}`;

// Test on Pixel 7 (412x915) and Galaxy S20 (360x800)
const browser = await chromium.launch({ headless: true });

for (const devName of ["Pixel 7", "Galaxy S8"]) {
  const device = devices[devName] || { viewport: { width: 360, height: 740 }, userAgent: "Mozilla/5.0 (Linux; Android 13; SM-G991B)" };
  const context = await browser.newContext({
    ...device,
    isMobile: true,
    hasTouch: true,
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
  await page.goto("http://localhost:3000/profile", { waitUntil: "networkidle" });
  await page.waitForTimeout(1000);

  const initialScroll = await page.evaluate(() => ({
    scrollX: window.scrollX,
    scrollY: window.scrollY,
    winWidth: window.innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
    bodyScrollWidth: document.body.scrollWidth,
  }));
  console.log(`[${devName}] Initial:`, initialScroll);

  // Now tap the Order History tab button
  const orderTab = page.locator("button:has-text('Order History')");
  await orderTab.tap();
  await page.waitForTimeout(500);

  const afterTabScroll = await page.evaluate(() => ({
    scrollX: window.scrollX,
    scrollY: window.scrollY,
    winWidth: window.innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
    bodyScrollWidth: document.body.scrollWidth,
  }));
  console.log(`[${devName}] After Order History tap:`, afterTabScroll);

  // Take screenshot
  await page.screenshot({ path: `qa_evidence/shift_test_${devName.replace(/\s+/g, "_")}.png` });

  // Now test swiping left/right
  await page.mouse.move(200, 400);
  await page.mouse.down();
  await page.mouse.move(50, 400);
  await page.mouse.up();
  await page.waitForTimeout(300);

  const afterSwipe = await page.evaluate(() => ({
    scrollX: window.scrollX,
    scrollY: window.scrollY,
  }));
  console.log(`[${devName}] After swipe:`, afterSwipe);

  await context.close();
}

await browser.close();
