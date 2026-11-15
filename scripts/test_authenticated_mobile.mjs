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

const supabaseAdmin = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);
const testEmail = "mobileqa_test2026@gmail.com";
const testPassword = "MobileQATestPassword@123";

// 1. Ensure test user exists
let user = null;
const { data: usersData } = await supabaseAdmin.auth.admin.listUsers();
const existing = usersData?.users?.find((u) => u.email === testEmail);
if (existing) {
  user = existing;
  await supabaseAdmin.auth.admin.updateUserById(user.id, {
    password: testPassword,
    user_metadata: { full_name: "Diksha Pratap" },
  });
} else {
  const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
    email: testEmail,
    password: testPassword,
    email_confirm: true,
    user_metadata: { full_name: "Diksha Pratap" },
  });
  if (error) throw error;
  user = created.user;
}

// 2. Sign in to obtain session tokens
const anonClient = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
const { data: authData, error: signInErr } = await anonClient.auth.signInWithPassword({
  email: testEmail,
  password: testPassword,
});
if (signInErr) throw signInErr;
const session = authData.session;

// 3. Ensure test orders exist for this user
const { data: existingOrders } = await supabaseAdmin
  .from("orders")
  .select("id")
  .eq("user_id", user.id);

if (!existingOrders || existingOrders.length === 0) {
  console.log("Seeding test orders for Diksha Pratap...");
  const { data: restaurants } = await supabaseAdmin.from("restaurants").select("id").limit(1);
  const restaurantId = restaurants?.[0]?.id || "dbb5a793-77b0-4d40-a666-c7bed6c201e5";

  await supabaseAdmin.from("orders").insert([
    {
      order_number: "#FAS00-952802",
      user_id: user.id,
      restaurant_id: restaurantId,
      order_type: "delivery",
      status: "placed",
      grand_total: 1426,
      item_total: 1350,
      discount_amount: 0,
      delivery_otp: "3829",
      delivery_address_snapshot: {
        name: "Diksha Pratap",
        flat_building: "Rita Villa",
        area_street: "Bandra West, Mumbai",
        city: "Mumbai",
        pincode: "400050",
        formatted_address: "Rita Villa, Bandra West, Mumbai, Mumbai - 400050",
      },
    },
    {
      order_number: "#FAS00-393103",
      user_id: user.id,
      restaurant_id: restaurantId,
      order_type: "delivery",
      status: "placed",
      grand_total: 859,
      item_total: 800,
      discount_amount: 0,
      delivery_otp: "1033",
      delivery_address_snapshot: {
        name: "Diksha Pratap",
        flat_building: "Rita Villa",
        area_street: "Bandra West, Mumbai",
        city: "Mumbai",
        pincode: "400050",
        formatted_address: "Rita Villa, Bandra West, Mumbai, Mumbai - 400050",
      },
    },
  ]);
}

// 4. Test with Playwright
const browser = await chromium.launch({ headless: true });
const base64Session = Buffer.from(JSON.stringify(session)).toString("base64");
const cookieValue = `base64-${base64Session}`;

const viewports = [
  { name: "Mobile_320", width: 320, height: 600 },
  { name: "Mobile_360", width: 360, height: 740 },
  { name: "Mobile_375", width: 375, height: 667 },
  { name: "Mobile_390", width: 390, height: 844 },
  { name: "Mobile_412", width: 412, height: 915 },
];

for (const vp of viewports) {
  const context = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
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
  await page.waitForTimeout(1000); // Wait for profile & orders to load

  const overflowReport = await page.evaluate(() => {
    const winWidth = window.innerWidth;
    const docWidth = document.documentElement.clientWidth;
    const scrollWidth = document.documentElement.scrollWidth;
    const bodyWidth = document.body.scrollWidth;

    const overflowingElements = [];
    document.querySelectorAll("*").forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.right > winWidth + 1 || rect.width > winWidth + 1) {
        overflowingElements.push({
          tag: el.tagName,
          className: (el.className || "").toString().slice(0, 80),
          rectRight: Math.round(rect.right),
          rectWidth: Math.round(rect.width),
          scrollWidth: el.scrollWidth,
          text: (el.innerText || "").slice(0, 30).replace(/\n/g, " "),
        });
      }
    });

    return {
      winWidth,
      docWidth,
      scrollWidth,
      bodyWidth,
      hasHorizontalOverflow: scrollWidth > winWidth,
      overflowingElements: overflowingElements.slice(0, 10),
    };
  });

  console.log(`\n[${vp.name}] winWidth=${overflowReport.winWidth} scrollWidth=${overflowReport.scrollWidth} overflow=${overflowReport.hasHorizontalOverflow ? "YES ❌" : "NO ✓"}`);
  if (overflowReport.hasHorizontalOverflow) {
    console.log(`   Overflowing elements (${overflowReport.overflowingElements.length}):`);
    for (const el of overflowReport.overflowingElements) {
      console.log(`   -> <${el.tag}> width=${el.rectWidth} right=${el.rectRight} text="${el.text}" class="${el.className}"`);
    }
  }

  // Take screenshot for visual inspection
  await page.screenshot({ path: `qa_evidence/test_${vp.name}_profile.png`, fullPage: false });
  await context.close();
}

await browser.close();
console.log("\nFinished mobile test.");
