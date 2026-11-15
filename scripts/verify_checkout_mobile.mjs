import { chromium } from "playwright";

const baseUrl = process.env.BASE_URL || "http://localhost:3000";
const viewports = [320, 390, 412];
const testCart = [
  {
    id: "mobile-layout-1",
    name: "Signature Wok Tossed Asian Noodles with Extra Long Details",
    restaurantName: "FASOO Kitchen Bandra West",
    price: 289,
    originalPrice: 349,
    quantity: 2,
    image: "/images/food-1.jpg",
    selectedOptions: ["Extra spicy", "No onions"],
    spice: "Hot",
  },
  {
    id: "mobile-layout-2",
    name: "Double Truffle Smash Cheeseburger",
    restaurantName: "FASOO Kitchen Bandra West",
    price: 199,
    quantity: 1,
    image: "/images/food-2.jpg",
  },
];

const browser = await chromium.launch({ headless: true });

try {
  for (const width of viewports) {
    const context = await browser.newContext({
      viewport: { width, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    const page = await context.newPage();
    await page.goto(`${baseUrl}/checkout`, { waitUntil: "domcontentloaded" });
    await page.evaluate((cart) => localStorage.setItem("fasoo_cart", JSON.stringify(cart)), testCart);
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.getByRole("heading", { name: /Signature Wok Tossed Asian Noodles/ }).waitFor();

    const report = await page.evaluate(() => {
      const docWidth = document.documentElement.scrollWidth;
      const viewportWidth = window.innerWidth;
      const candidates = Array.from(document.querySelectorAll("body *"))
        .map((element) => {
          const rect = element.getBoundingClientRect();
          return {
            tag: element.tagName,
            text: (element.textContent || "").trim().replace(/\s+/g, " ").slice(0, 80),
            left: Math.round(rect.left),
            right: Math.round(rect.right),
          };
        })
        .filter((item) => item.right > viewportWidth + 1 || item.left < -1)
        .slice(0, 8);
      const buttons = Array.from(document.querySelectorAll("button"))
        .filter((button) => /Save instructions|Checkout|Pay|Place order/i.test(button.textContent || ""))
        .map((button) => {
          const rect = button.getBoundingClientRect();
          return { text: button.textContent?.trim().replace(/\s+/g, " "), width: Math.round(rect.width), height: Math.round(rect.height) };
        });
      const cartItemCount = document.querySelectorAll("h3").length;
      return { viewportWidth, docWidth, overflow: docWidth > viewportWidth, candidates, buttons, cartItemCount };
    });

    await page.screenshot({ path: `qa_evidence/final_checkout_${width}.png`, fullPage: true });
    console.log(`${width}px`, JSON.stringify(report));
    if (report.overflow) throw new Error(`Horizontal overflow at ${width}px`);
    await context.close();
  }
} finally {
  await browser.close();
}
