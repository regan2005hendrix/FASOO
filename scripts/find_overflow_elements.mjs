import { chromium } from "playwright";

async function main() {
  const browser = await chromium.launch({ headless: true });
  // Test common mobile widths: 360 (Galaxy), 375 (iPhone SE), 390 (iPhone 14/Android), 412 (Pixel)
  const widths = [360, 375, 390, 412];

  for (const width of widths) {
    console.log(`\n========================================`);
    console.log(`TESTING VIEWPORT: ${width} x 800`);
    console.log(`========================================`);

    const page = await browser.newPage({
      viewport: { width, height: 800 },
      userAgent: "Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/116.0.0.0 Mobile Safari/537.36",
    });

    // Test routes: /, /profile, /cart, /checkout, /orders, /delivery, /admin
    const routes = ["/profile", "/", "/cart", "/checkout", "/orders"];

    for (const route of routes) {
      await page.goto(`http://localhost:3000${route}`, { waitUntil: "networkidle" });

      const pageMetrics = await page.evaluate(() => {
        const docWidth = document.documentElement.clientWidth;
        const scrollWidth = document.documentElement.scrollWidth;
        const bodyWidth = document.body.scrollWidth;
        const windowWidth = window.innerWidth;

        // Find all elements overflowing windowWidth
        const allElements = Array.from(document.querySelectorAll("*"));
        const overflowing = [];

        for (const el of allElements) {
          const rect = el.getBoundingClientRect();
          if (rect.right > windowWidth + 1 || rect.width > windowWidth + 1) {
            overflowing.push({
              tag: el.tagName,
              id: el.id,
              className: el.className?.toString ? el.className.toString().slice(0, 100) : "",
              rectRight: Math.round(rect.right),
              rectWidth: Math.round(rect.width),
              scrollWidth: el.scrollWidth,
              clientWidth: el.clientWidth,
              textSnippet: el.innerText ? el.innerText.slice(0, 40).replace(/\n/g, " ") : "",
            });
          }
        }

        return {
          windowWidth,
          docWidth,
          scrollWidth,
          bodyWidth,
          hasOverflow: scrollWidth > windowWidth,
          overflowingCount: overflowing.length,
          topOverflowing: overflowing.slice(0, 10),
        };
      });

      console.log(`Route [${route.padEnd(10)}] scrollWidth=${pageMetrics.scrollWidth} windowWidth=${pageMetrics.windowWidth} overflow=${pageMetrics.hasOverflow ? "YES ❌" : "NO ✓"}`);
      if (pageMetrics.hasOverflow) {
        console.log(`   Overflowing elements (${pageMetrics.overflowingCount}):`);
        for (const item of pageMetrics.topOverflowing) {
          console.log(`   -> <${item.tag}> class="${item.className}" right=${item.rectRight}px width=${item.rectWidth}px text="${item.textSnippet}"`);
        }
      }
    }

    await page.close();
  }

  await browser.close();
}

main().catch(console.error);
