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
const { data: authData } = await anonClient.auth.signInWithPassword({
  email: testEmail,
  password: testPassword,
});
const session = authData.session;
const base64Session = Buffer.from(JSON.stringify(session)).toString("base64");
const cookieValue = `base64-${base64Session}`;

const browser = await chromium.launch({ headless: true });
const width = 360; // Narrow Android phone (Galaxy S20/S21/A series)

const context = await browser.newContext({
  viewport: { width, height: 800 },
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

async function checkOverflow(label) {
  const data = await page.evaluate(() => {
    const winWidth = window.innerWidth;
    const docWidth = document.documentElement.clientWidth;
    const scrollWidth = document.documentElement.scrollWidth;
    const bodyScrollWidth = document.body.scrollWidth;

    const badElements = [];
    document.querySelectorAll("*").forEach((el) => {
      const rect = el.getBoundingClientRect();
      // check if element extends past the right viewport boundary
      if (rect.right > winWidth + 0.5) {
        badElements.push({
          tag: el.tagName,
          className: (el.className || "").toString().slice(0, 70),
          rectRight: Math.round(rect.right),
          rectWidth: Math.round(rect.width),
          rectLeft: Math.round(rect.left),
          scrollWidth: el.scrollWidth,
          text: (el.innerText || "").slice(0, 30).replace(/\n/g, " "),
        });
      }
    });

    return {
      winWidth,
      scrollWidth,
      bodyScrollWidth,
      isOverflowing: scrollWidth > winWidth,
      badElementsCount: badElements.length,
      badElements: badElements.slice(0, 15),
    };
  });

  console.log(`\n[CHECK: ${label}] winWidth=${data.winWidth} docScrollWidth=${data.scrollWidth} bodyScrollWidth=${data.bodyScrollWidth} OVERFLOW=${data.isOverflowing ? "CRITICAL ❌" : "NONE ✓"}`);
  if (data.isOverflowing) {
    console.log(`   Offending Elements (${data.badElementsCount}):`);
    data.badElements.forEach(el => {
      console.log(`   -> <${el.tag}> left=${el.rectLeft} right=${el.rectRight} width=${el.rectWidth} text="${el.text}" class="${el.className}"`);
    });
  }
}

// 1. Check Profile - Addresses tab
await page.goto("http://localhost:3000/profile", { waitUntil: "networkidle" });
await page.waitForTimeout(500);
await checkOverflow("Profile: Addresses Tab");

// 2. Check Profile - Orders tab
await page.click("text=Order History");
await page.waitForTimeout(500);
await checkOverflow("Profile: Orders Tab");

// 3. Check Profile - Account tab
await page.click("text=Account Details");
await page.waitForTimeout(500);
await checkOverflow("Profile: Account Tab");

// 4. Check Profile - Rewards tab
await page.click("text=Referrals & Rewards");
await page.waitForTimeout(500);
await checkOverflow("Profile: Rewards Tab");

// 5. Check Cart
await page.goto("http://localhost:3000/cart", { waitUntil: "networkidle" });
await page.waitForTimeout(500);
await checkOverflow("Cart Page");

// 6. Check Checkout
await page.goto("http://localhost:3000/checkout", { waitUntil: "networkidle" });
await page.waitForTimeout(500);
await checkOverflow("Checkout Page");

// 7. Check Orders tracking
await page.goto("http://localhost:3000/orders", { waitUntil: "networkidle" });
await page.waitForTimeout(500);
await checkOverflow("Orders Tracking Page");

// 8. Check Home
await page.goto("http://localhost:3000/", { waitUntil: "networkidle" });
await page.waitForTimeout(500);
await checkOverflow("Home Page");

// 9. Check Partner
await page.goto("http://localhost:3000/partner", { waitUntil: "networkidle" });
await page.waitForTimeout(500);
await checkOverflow("Partner Page");

// 10. Check Admin
await page.goto("http://localhost:3000/admin", { waitUntil: "networkidle" });
await page.waitForTimeout(500);
await checkOverflow("Admin Portal");

await browser.close();
