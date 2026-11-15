import { chromium } from "playwright";

async function verifyCartDrawer() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
  });
  const page = await context.newPage();

  await page.addInitScript(() => {
    localStorage.setItem(
      "fasoo_cart",
      JSON.stringify([
        {
          id: "dish-1",
          dishId: "dish-1",
          name: "Signature Wok Tossed Asian Noodles",
          price: 260,
          quantity: 2,
          restaurant: "Nori & Noodles",
          restaurantName: "Nori & Noodles",
          spiceLevel: "Medium",
          addons: [],
        },
      ])
    );
  });

  await page.goto("http://localhost:3000/", { waitUntil: "networkidle" });
  await page.waitForTimeout(500);

  // Click floating cart button
  await page.click('button:has-text("Your Cart")');
  console.log("Clicked 'Your Cart'");
  await page.waitForTimeout(500);

  // Click Open Checkout button
  await page.click('a[href="/checkout"]:has-text("Open Checkout")');
  await page.waitForURL("**/checkout");
  console.log("Successfully navigated to:", page.url());

  await browser.close();
}

verifyCartDrawer().catch(console.error);
