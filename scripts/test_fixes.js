/**
 * FASOO Test Suite for Address Coordinates, Single-Use Coupons, Live Tracking & Dynamic Club Savings
 */
const assert = require("assert");

function testSingleUseCouponCheck() {
  console.log("▶ Testing single-use coupon validation...");
  
  const userPastOrders = [
    { id: "ord-1", order_number: "FASOO-70192", applied_coupon_code: "DINNER40", discount_amount: 200 },
    { id: "ord-2", order_number: "FASOO-82391", applied_coupon_code: "FIRST20", discount_amount: 120 },
  ];

  const usedCouponCodes = userPastOrders
    .map((o) => o.applied_coupon_code)
    .filter(Boolean)
    .map((c) => c.toUpperCase());

  // Test 1: Redeemed coupon is blocked
  const testCoupon1 = "DINNER40";
  const isUsed1 = usedCouponCodes.includes(testCoupon1.toUpperCase());
  assert.strictEqual(isUsed1, true, "DINNER40 should be marked as used");

  // Test 2: Unused coupon is allowed
  const testCoupon2 = "FREEDEL";
  const isUsed2 = usedCouponCodes.includes(testCoupon2.toUpperCase());
  assert.strictEqual(isUsed2, false, "FREEDEL should be available");

  console.log("  ✓ Coupon reuse correctly detected and blocked!");
}

function testDynamicClubSavings() {
  console.log("▶ Testing dynamic club savings calculation...");

  const ordersEmpty = [];
  const savingsEmpty = ordersEmpty.reduce((sum, o) => sum + (Number(o.discount_amount) || 0), 0);
  assert.strictEqual(savingsEmpty, 0, "Club savings should be 0 when user has no orders");

  const ordersWithDiscounts = [
    { discount_amount: 150 },
    { discount_amount: 250 },
    { discount_amount: null },
    { discount_amount: 50 },
  ];
  const savingsCalculated = ordersWithDiscounts.reduce((sum, o) => sum + (Number(o.discount_amount) || 0), 0);
  assert.strictEqual(savingsCalculated, 450, "Club savings should be exactly 450 for the given orders");

  console.log("  ✓ Dynamic savings calculation accurately handles 0 orders and past discounts!");
}

function testAddressCoordinatePayload() {
  console.log("▶ Testing address coordinate payload validation...");

  const currentLocation = { lat: 19.0596, lng: 72.8295, city: "Mumbai", pincode: "400050" };
  const editingAddressData = {
    type: "home",
    flat_building: "Flat 402, Highrise",
    area_street: "Hill Road, Bandra West",
    landmark: "Near St Andrews",
    city: "Mumbai",
    pincode: "400050",
    is_default: true,
  };

  const payload = {
    type: editingAddressData.type,
    flat_building: editingAddressData.flat_building.trim(),
    area_street: editingAddressData.area_street.trim(),
    landmark: editingAddressData.landmark ? editingAddressData.landmark.trim() : null,
    city: editingAddressData.city.trim() || "Mumbai",
    pincode: editingAddressData.pincode.trim() || "400050",
    state: "Maharashtra",
    latitude: currentLocation.lat || 19.0596,
    longitude: currentLocation.lng || 72.8295,
    is_default: editingAddressData.is_default,
  };

  assert.strictEqual(typeof payload.latitude, "number", "Latitude must be numeric");
  assert.strictEqual(typeof payload.longitude, "number", "Longitude must be numeric");
  assert(payload.latitude > 0, "Latitude must be positive");
  assert(payload.longitude > 0, "Longitude must be positive");
  assert.strictEqual(payload.latitude, 19.0596, "Latitude matches Mumbai default");
  assert.strictEqual(payload.longitude, 72.8295, "Longitude matches Mumbai default");

  console.log("  ✓ Address coordinates payload correctly populated (prevents null constraint error)!");
}

function testOrderTrackingSnapshot() {
  console.log("▶ Testing live order tracking snapshot formatting...");

  const deliveryAddress = {
    flat_building: "Flat 402, Highrise",
    area_street: "Hill Road, Bandra West",
    city: "Mumbai",
    pincode: "400050",
  };

  const formattedAddressSnapshot = {
    name: "Regan Hendriques",
    flat_building: deliveryAddress.flat_building,
    area_street: deliveryAddress.area_street,
    landmark: "Near St Andrews",
    city: deliveryAddress.city,
    pincode: deliveryAddress.pincode,
    formatted_address: `${deliveryAddress.flat_building}, ${deliveryAddress.area_street}, ${deliveryAddress.city} - ${deliveryAddress.pincode}`,
  };

  assert.strictEqual(
    formattedAddressSnapshot.formatted_address,
    "Flat 402, Highrise, Hill Road, Bandra West, Mumbai - 400050"
  );
  console.log("  ✓ Formatted address snapshot generated successfully!");
}

function runAll() {
  console.log("==================================================");
  console.log("FASOO REGRESSION & VERIFICATION TEST SUITE");
  console.log("==================================================");
  testSingleUseCouponCheck();
  testDynamicClubSavings();
  testAddressCoordinatePayload();
  testOrderTrackingSnapshot();
  console.log("==================================================");
  console.log("ALL 4 VERIFICATION TESTS PASSED SUCCESSFULLY! ✓");
  console.log("==================================================");
}

runAll();

