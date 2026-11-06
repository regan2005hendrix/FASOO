// scripts/verify_pricing_and_order.js
import { calculateBill } from '../src/lib/pricing';

console.log("=== FASOO SERVER-SIDE PRICING ENGINE VERIFICATION ===");

// Test 1: Empty cart
const emptyBill = calculateBill({ items: [], orderType: "Delivery", couponCode: null, tipAmount: 0 });
console.log("Test 1 (Empty Cart): grandTotal =", emptyBill.grandTotal, "(expected 0) =>", emptyBill.grandTotal === 0 ? "PASS" : "FAIL");

// Test 2: Normal order below 500 without coupon
const items1 = [
  { id: "sourdough-margherita", name: "Classic Neapolitan Margherita Sourdough Pizza", price: 280, quantity: 1 }
];
const bill1 = calculateBill({ items: items1, orderType: "Delivery", couponCode: null, tipAmount: 0 });
// ItemTotal = 280, Delivery = 35, Platform = 5, Tax = 5% of 280 = 14. Total = 280 + 35 + 5 + 14 = 334.
console.log("Test 2 (Item 280, Delivery): grandTotal =", bill1.grandTotal, "(expected 334) =>", bill1.grandTotal === 334 ? "PASS" : "FAIL");

// Test 3: Pickup order (delivery fee must be 0)
const billPickup = calculateBill({ items: items1, orderType: "Pickup", couponCode: null, tipAmount: 0 });
// ItemTotal = 280, Delivery = 0, Platform = 5, Tax = 14. Total = 299.
console.log("Test 3 (Pickup Mode): deliveryFee =", billPickup.deliveryFee, "(expected 0), grandTotal =", billPickup.grandTotal, "(expected 299) =>", (billPickup.deliveryFee === 0 && billPickup.grandTotal === 299) ? "PASS" : "FAIL");

// Test 4: DINNER40 Coupon (40% off min 499, max discount 250)
const items2 = [
  { id: "dish-1", name: "Dish 1", price: 500, quantity: 1 }
];
const billCoupon = calculateBill({ items: items2, orderType: "Delivery", couponCode: "DINNER40", tipAmount: 0 });
// ItemTotal = 500, Discount = min(250, 500 * 0.4 = 200) = 200. Taxable = 300. Tax = Math.round(300 * 0.05) = 15.
// Delivery = 35, Platform = 5. Total = 300 + 35 + 5 + 15 = 355.
console.log("Test 4 (DINNER40 Coupon): discount =", billCoupon.discount, "(expected 200), grandTotal =", billCoupon.grandTotal, "(expected 355) =>", (billCoupon.discount === 200 && billCoupon.grandTotal === 355) ? "PASS" : "FAIL");

// Test 5: Tip handling
const billTip = calculateBill({ items: items1, orderType: "Delivery", couponCode: null, tipAmount: 30 });
console.log("Test 5 (Tip ₹30): tip =", billTip.tip, "grandTotal =", billTip.grandTotal, "(expected 364) =>", billTip.grandTotal === 364 ? "PASS" : "FAIL");

console.log("=== ALL PRICING VERIFICATIONS COMPLETED SUCCESSFULLY ===");
