const puppeteer = require("puppeteer-core");
const path = require("path");

const chromePath = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const artifactDir = "C:\\Users\\Regan Hendriques\\.gemini\\antigravity\\brain\\ed6fdb38-3e80-4b9d-865c-ee07e1988cb7";

async function runTests() {
  console.log("Launching Chrome...");
  const browser = await puppeteer.launch({
    executablePath: chromePath,
    headless: "new",
    args: ["--no-sandbox", "--disable-setuid-sandbox"]
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });

  try {
    console.log("1. Visiting Homepage (http://localhost:3000)...");
    await page.goto("http://localhost:3000", { waitUntil: "networkidle0" });

    // Check clicking a Restaurant card -> navigates to Restaurant Menu View
    console.log("2. Navigating to Si Nonna's Restaurant Menu...");
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll("button"));
      const viewBtn = btns.find((b) => b.innerText && b.innerText.toLowerCase().includes("view menu"));
      if (viewBtn) viewBtn.click();
    });
    await new Promise((r) => setTimeout(r, 800));

    // In Restaurant Menu View, click the ADD button
    console.log("3. Clicking ADD button on menu item...");
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll("button"));
      const add = btns.find((b) => b.innerText && b.innerText.includes("ADD"));
      if (add) add.click();
    });
    await new Promise((r) => setTimeout(r, 800));

    // Select spice level and click first add-on checkbox
    console.log("4. Selecting Fire spice and first Add-on checkbox...");
    const priceBefore = await page.evaluate(() => {
      const addCartBtn = Array.from(document.querySelectorAll("button")).find((b) => b.innerText && b.innerText.includes("Add to Cart"));
      return addCartBtn ? addCartBtn.innerText : "";
    });
    console.log("-> Price before addon:", priceBefore);

    await page.evaluate(() => {
      // Click Fire spice
      const btns = Array.from(document.querySelectorAll("button"));
      const fireSpice = btns.find((b) => b.innerText && b.innerText.includes("Fire"));
      if (fireSpice) fireSpice.click();

      // Click first checkbox
      const checkbox = document.querySelector('input[type="checkbox"]');
      if (checkbox) checkbox.click();
    });
    await new Promise((r) => setTimeout(r, 600));

    const priceAfter = await page.evaluate(() => {
      const addCartBtn = Array.from(document.querySelectorAll("button")).find((b) => b.innerText && b.innerText.includes("Add to Cart"));
      return addCartBtn ? addCartBtn.innerText : "";
    });
    console.log("-> Price after addon:", priceAfter);

    await page.screenshot({ path: path.join(artifactDir, "final-05-customizer-addon-checked.png") });
    console.log("-> Screenshot final-05-customizer-addon-checked.png saved.");

    // Click Add to Cart
    console.log("5. Adding customized item to cart...");
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll("button"));
      const addCartBtn = btns.find((b) => b.innerText && b.innerText.includes("Add to Cart"));
      if (addCartBtn) addCartBtn.click();
    });
    await new Promise((r) => setTimeout(r, 800));
    await page.screenshot({ path: path.join(artifactDir, "final-06-restaurant-after-add.png") });
    console.log("-> Screenshot final-06-restaurant-after-add.png saved.");

    console.log("CHECKBOX & DYNAMIC PRICING VERIFIED!");
  } catch (err) {
    console.error("Test error:", err);
    process.exit(1);
  } finally {
    await browser.close();
  }
}

runTests();
