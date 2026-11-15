import { chromium } from "playwright";

const routes = [
  "/",
  "/cart",
  "/checkout",
  "/profile",
  "/partner",
  "/admin",
  "/privacy",
  "/terms",
  "/hygiene",
  "/refunds",
  "/support"
];

const viewports = [
  { name: "Android 360", width: 360, height: 800 },
  { name: "iPhone SE 375", width: 375, height: 667 },
  { name: "iPhone 14/15 390", width: 390, height: 844 },
  { name: "Pixel 7 412", width: 412, height: 915 },
];

async function run() {
  const browser = await chromium.launch({ headless: true });
  const results = [];

  for (const vp of viewports) {
    const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
    
    for (const route of routes) {
      try {
        await page.goto(`http://localhost:3000${route}`, { waitUntil: "networkidle", timeout: 15000 });
        const overflow = await page.evaluate(() => {
          const docW = document.documentElement.clientWidth;
          const scrollW = document.documentElement.scrollWidth;
          const bodyScrollW = document.body.scrollWidth;
          const badElements = [];
          document.querySelectorAll("*").forEach(el => {
            const r = el.getBoundingClientRect();
            if (r.right > docW + 1) {
              badElements.push({
                tag: el.tagName,
                class: (el.className || "").toString().slice(0, 60),
                right: Math.round(r.right),
                text: (el.innerText || "").slice(0, 30)
              });
            }
          });
          return {
            docW,
            scrollW,
            bodyScrollW,
            hasOverflow: scrollW > docW || bodyScrollW > docW,
            badCount: badElements.length,
            badElements: badElements.slice(0, 5)
          };
        });

        results.push({
          viewport: vp.name,
          route,
          ...overflow
        });
      } catch (err) {
        results.push({
          viewport: vp.name,
          route,
          error: err.message
        });
      }
    }
    await page.close();
  }

  await browser.close();

  const failed = results.filter(r => r.hasOverflow || r.error);
  console.log(`\n=== AUDIT RESULTS: Total Tested: ${results.length}, Overflows: ${failed.length} ===\n`);
  if (failed.length > 0) {
    console.log(JSON.stringify(failed, null, 2));
  } else {
    console.log("ALL PAGES PASSED! ZERO HORIZONTAL OVERFLOW ACROSS ALL VIEWPORTS (360px - 412px)!");
  }
}

run().catch(console.error);
