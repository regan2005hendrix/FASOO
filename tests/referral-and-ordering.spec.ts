import { test, expect } from "@playwright/test";

test.describe("FASOO Senior QA Suite — Viral Referrals & Core User Flows", () => {
  test("1. Inbound Referral Link captures code and displays welcome toast", async ({ page }) => {
    // Navigate with ?ref=FASOO-QA150
    await page.goto("/?ref=FASOO-QA150");

    // Wait for client-side hydration toast
    const toast = page.locator("text=FASOO-QA150").first();
    await expect(toast).toBeVisible({ timeout: 15000 });

    // Verify localStorage has the referral code
    const storedCode = await page.evaluate(() => localStorage.getItem("fasoo_referral_code"));
    expect(storedCode).toBe("FASOO-QA150");
  });

  test("2. Refer & Earn Modal opens and displays viral rewards details", async ({ page }) => {
    await page.goto("/");

    // Click Refer & Earn button
    const referButton = page.getByRole("button", { name: /Refer & Earn|Earn ₹150/i }).first();
    await expect(referButton).toBeVisible({ timeout: 10000 });
    await referButton.click();

    // Verify dialog opens
    const dialog = page.locator("[role='dialog']");
    await expect(dialog).toBeVisible({ timeout: 5000 });

    // Verify Give 150 Get 150 header content
    await expect(page.getByRole("heading", { name: /Invite Friends/i })).toBeVisible();
    await expect(page.locator("text=Give ₹150, Get ₹150").first()).toBeVisible();
  });

  test("3. Profile Rewards Hub renders referral tab and vouchers", async ({ page }) => {
    await page.goto("/profile?tab=rewards");

    // Verify tab button exists
    const rewardsTab = page.getByRole("button", { name: /Referrals & Rewards/i }).first();
    await expect(rewardsTab).toBeVisible({ timeout: 10000 });

    // Verify rewards content
    await expect(
      page.getByRole("heading", { name: /Invite Friends & Earn ₹150 Vouchers/i })
    ).toBeVisible({ timeout: 10000 });

    // Verify WhatsApp sharing action
    await expect(page.getByRole("button", { name: "Share on WhatsApp" })).toBeVisible();
  });

  test("4. Cart pre-loads referral code and shows rewards navigation", async ({ page }) => {
    // Pre-populate referral code in browser localStorage
    await page.addInitScript(() => {
      localStorage.setItem("fasoo_referral_code", "FASOO-QA150");
    });

    // Navigate to Cart
    await page.goto("/cart");

    // Check Coupons & Offers section is visible
    await expect(page.getByRole("heading", { name: "Coupons & Offers" })).toBeVisible({ timeout: 10000 });

    // Check custom coupon input has preloaded the referral code
    const couponInput = page.getByPlaceholder("Enter Promo or Referral Code (e.g. FASOO150)");
    await expect(couponInput).toHaveValue("FASOO-QA150", { timeout: 10000 });

    // Verify rewards hub link exists
    await expect(page.getByRole("link", { name: /My Referral Rewards/i })).toBeVisible();
  });

  test("5. Mandatory Address Gate blocks checkout when no address is present", async ({ page }) => {
    await page.goto("/cart");

    // Verify address destination block is rendered
    await expect(page.getByRole("heading", { name: "Delivery Address Destination" })).toBeVisible({ timeout: 10000 });

    // Confirm that address is required / prompt to sign in or add address is visible
    const addressAction = page.getByRole("button", { name: /Select Address|Add Address|Enter Address/i }).first();
    await expect(addressAction).toBeVisible({ timeout: 10000 });
  });
});
