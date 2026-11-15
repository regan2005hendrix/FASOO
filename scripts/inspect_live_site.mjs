import { chromium } from "playwright";

async function main() {
  const browser = await chromium.launch({ headless: true });
  const widths = [360, 375, 390, 412];

  for (const width of widths) {
    const page = await browser.newPage({
      viewport: { width, height: 800 },
      userAgent: "Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/116.0.0.0 Mobile Safari/537.36",
    });

    const routes = ["/", "/profile", "/cart", "/checkout", "/orders"];

    for (const route of routes) {
      try {
        await page.goto(`https://fasoofood.vercel.app${route}`, { waitUntil: "networkidle", timeout: 15000 });
        const report = await page.evaluate(() => {
          const winWidth = window.innerWidth;
          const scrollWidth = document.documentElement.scrollWidth;
          const docWidth = document.documentElement.clientWidth;
          const bodyWidth = document.body.scrollWidth;

          const overflowing = [];
          document.querySelectorAll("*").forEach((el) => {
            const rect = el.getBoundingClientRect();
            if (rect.right > winWidth + 1 || rect.width > winWidth + 1) {
              overflowing.push({
                tag: el.tagName,
                className: (el.className || "").toString().slice(0, 80),
                rectRight: Math.round(rect.right),
                rectWidth: Math.round(rect.width),
                scrollWidth: el.scrollWidth,
                text: (el.innerText || "").slice(0, 30).replace(/\n/g, " "),
              });
            }
          });

          return { winWidth, scrollWidth, hasOverflow: scrollWidth > winWidth, overflowing: overflowing.slice(0, 5) };
        });

        console.log(`[LIVE ${width}px] ${route.padEnd(10)}: winWidth=${report.winWidth} scrollWidth=${report.scrollWidth} overflow=${report.hasOverflow ? "YES ❌" : "NO ✓"}`);
        if (report.hasOverflow) {
          for (const el of report.overflowing) {
            console.log(`   -> <${el.tag}> width=${el.rectWidth} right=${el.rectRight} text="${el.text}" class="${el.className}"`);
          }
        }
      } catch (e) {
        console.log(`[LIVE ${width}px] ${route}: Error ${e.message}`);
      }
    }

    await page.close();
  }

  await browser.close();
}

main().catch(console.error);
