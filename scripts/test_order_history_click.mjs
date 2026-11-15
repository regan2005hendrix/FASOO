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
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  userAgent: "Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/116.0.0.0 Mobile Safari/537.36",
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

// Click "Order History" tab
await page.click("text=Order History");
await page.waitForTimeout(500);

await page.screenshot({ path: "qa_evidence/test_orders_tab_390.png", fullPage: true });

const metrics = await page.evaluate(() => {
  const winWidth = window.innerWidth;
  const scrollWidth = document.documentElement.scrollWidth;
  const cards = Array.from(document.querySelectorAll("div.bg-white")).map(c => ({
    width: Math.round(c.getBoundingClientRect().width),
    right: Math.round(c.getBoundingClientRect().right),
    left: Math.round(c.getBoundingClientRect().left),
  }));
  return { winWidth, scrollWidth, cards: cards.slice(0, 5) };
});

console.log("Order history metrics:", metrics);
await browser.close();
