import { chromium } from "playwright";

async function run() {
  const browser = await chromium.launch({ headless: true });
  const widths = [360, 375, 390, 412, 768];

  for (const width of widths) {
    const page = await browser.newPage({ viewport: { width, height: 800 } });
    await page.goto("http://localhost:3000/profile", { waitUntil: "networkidle" });

    const res = await page.evaluate(() => {
      const destAddress = "Rita Villa, Bandra West, Mumbai, Mumbai - 400050";
      const testDiv = document.createElement("div");
      testDiv.className = "bg-white rounded-[20px] sm:rounded-[24px] p-3.5 sm:p-5 border border-purple-100 shadow-xs hover:shadow-md transition-all flex flex-col md:flex-row items-start md:items-center justify-between gap-3 sm:gap-4 w-full max-w-full overflow-hidden";
      testDiv.innerHTML = `
        <div class="space-y-1.5 flex-1 min-w-0 w-full overflow-hidden">
          <div class="flex items-center gap-1.5 sm:gap-2.5 flex-wrap">
            <span class="font-mono font-black text-[11px] sm:text-xs text-[#0A1068] bg-purple-50 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg border border-purple-100">
              #FAS00-952802
            </span>
            <span class="text-[9px] sm:text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-800">
              PLACED
            </span>
            <span class="font-mono font-black text-[9px] sm:text-[10px] text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
              OTP: 3829
            </span>
            <span class="text-[11px] sm:text-xs text-slate-400 font-semibold whitespace-nowrap">
              • 14 Nov 2026
            </span>
          </div>
          <div class="text-xs font-semibold text-slate-600 space-y-0.5 min-w-0 w-full">
            <p>Mode: <span class="font-bold text-[#0A1068] capitalize">Delivery</span></p>
            <p class="text-slate-700 flex items-center gap-1 min-w-0 w-full overflow-hidden">
              <span class="text-slate-400 font-bold shrink-0">Destination:</span>
              <span class="font-medium truncate flex-1 min-w-0" title="${destAddress}">${destAddress}</span>
            </p>
          </div>
        </div>
        <div class="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 w-full md:w-auto border-t md:border-t-0 border-slate-100 pt-3 md:pt-0 shrink-0">
          <div class="flex items-center justify-between sm:block text-left sm:text-right pr-0 sm:pr-2">
            <div class="text-[10px] text-slate-400 font-bold uppercase">Total Paid</div>
            <div class="text-base font-black text-[#0A1068]">₹1,426</div>
          </div>
          <div class="flex items-center gap-2 w-full sm:w-auto">
            <button type="button" class="flex-1 sm:flex-initial justify-center bg-[#0A1068] hover:bg-[#141A88] text-[#CCFF00] font-black text-xs py-2 px-3 sm:px-4 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 active:scale-95 shadow-sm whitespace-nowrap">
              <span>Track Live Order</span><span>🛵</span>
            </button>
            <button type="button" class="text-center bg-slate-100 hover:bg-slate-200 text-[#0A1068] font-black text-xs py-2 px-3 sm:px-3.5 rounded-xl transition-all whitespace-nowrap">
              Reorder
            </button>
          </div>
        </div>
      `;
      document.querySelector("main").appendChild(testDiv);
      return {
        docWidth: document.documentElement.clientWidth,
        scrollWidth: document.documentElement.scrollWidth,
        overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      };
    });

    console.log(`Width ${width}px:`, res);
    await page.close();
  }

  await browser.close();
}

run().catch(console.error);
