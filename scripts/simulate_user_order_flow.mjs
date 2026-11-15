import { chromium } from "playwright";

async function run() {
  const browser = await chromium.launch({ headless: true });
  // Android viewport: 390 x 844
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    userAgent: "Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/116.0.0.0 Mobile Safari/537.36",
    deviceScaleFactor: 2.75, // Real mobile density
    isMobile: true,
    hasTouch: true,
  });

  const page = await context.newPage();

  console.log("=== Step 1: Open Home Page ===");
  await page.goto("http://localhost:3000/", { waitUntil: "networkidle" });
  await page.screenshot({ path: "qa_evidence/flow_1_home.png" });

  console.log("=== Step 2: Add Dish to Cart ===");
  // Click first "Add" button
  const addBtn = await page.$("button:has-text('ADD')");
  if (addBtn) {
    await addBtn.click();
    console.log("Clicked ADD button");
    await page.waitForTimeout(600);
  } else {
    console.log("ADD button not found, adding via localStorage");
    await page.evaluate(() => {
      localStorage.setItem("fasoo_cart", JSON.stringify([
        {
          id: "647c169f-43b0-4b09-8568-2532fa17d63b",
          name: "Signature Gourmet Meal",
          price: 299,
          quantity: 2,
        }
      ]));
      window.dispatchEvent(new Event("storage"));
    });
  }

  console.log("=== Step 3: Go to /cart ===");
  await page.goto("http://localhost:3000/cart", { waitUntil: "networkidle" });
  await page.waitForTimeout(500);
  await page.screenshot({ path: "qa_evidence/flow_2_cart.png" });

  const cartMetrics = await page.evaluate(() => {
    return {
      winWidth: window.innerWidth,
      docWidth: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
      scrollX: window.scrollX,
      bodyScrollWidth: document.body.scrollWidth,
    };
  });
  console.log("Cart metrics:", cartMetrics);

  console.log("=== Step 4: Go to /checkout ===");
  await page.goto("http://localhost:3000/checkout", { waitUntil: "networkidle" });
  await page.waitForTimeout(500);
  await page.screenshot({ path: "qa_evidence/flow_3_checkout.png" });

  const checkoutMetrics = await page.evaluate(() => {
    return {
      winWidth: window.innerWidth,
      docWidth: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
      scrollX: window.scrollX,
      bodyScrollWidth: document.body.scrollWidth,
    };
  });
  console.log("Checkout metrics:", checkoutMetrics);

  console.log("=== Step 5: Go to /orders ===");
  await page.goto("http://localhost:3000/orders", { waitUntil: "networkidle" });
  await page.waitForTimeout(500);
  await page.screenshot({ path: "qa_evidence/flow_4_orders.png" });

  const ordersMetrics = await page.evaluate(() => {
    return {
      winWidth: window.innerWidth,
      docWidth: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
      scrollX: window.scrollX,
      bodyScrollWidth: document.body.scrollWidth,
    };
  });
  console.log("Orders metrics:", ordersMetrics);

  await browser.close();
  console.log("Flow simulation complete.");
}

run().catch(console.error);
