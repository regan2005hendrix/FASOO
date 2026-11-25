const { test, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const ts = require("typescript");

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "fasoo-chatbot-tests-"));
const compiled = ts.transpileModule(
  fs.readFileSync(path.join(process.cwd(), "src/lib/chatbot/fasooChatEngine.ts"), "utf8"),
  {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  }
).outputText;

const enginePath = path.join(tmpDir, "fasooChatEngine.js");
fs.writeFileSync(enginePath, compiled);
after(() => {
  try {
    fs.unlinkSync(enginePath);
    fs.rmdirSync(tmpDir);
  } catch {
    // ignore cleanup issues
  }
});

const engine = require(enginePath);

const sampleDishes = [
  {
    id: "smash-house-2",
    name: "Double Truffle Smash Cheeseburger",
    dishTitle: "Double Truffle Smash Cheeseburger",
    restaurantId: "smash-house",
    restaurantName: "The Smash House",
    cuisine: "Burgers",
    price: 290,
    originalPrice: 350,
    stockCount: 40,
    rating: "4.5",
    timing: "25–35 min",
    image: "/assets/food-burger-clean.png",
    isVeg: false,
    description: "Twin smashed patties with cheddar.",
    ingredients: ["Brioche bun", "Cheddar"],
  },
  {
    id: "smash-house-3",
    name: "Crispy Paneer & Jalapeno Burger",
    dishTitle: "Crispy Paneer & Jalapeno Burger",
    restaurantId: "smash-house",
    restaurantName: "The Smash House",
    cuisine: "Burgers",
    price: 240,
    originalPrice: 290,
    stockCount: 30,
    rating: "4.6",
    timing: "20–25 min",
    image: "/assets/dish-paneer-burger.webp",
    isVeg: true,
    description: "Crispy paneer patty on toasted brioche.",
    ingredients: ["Paneer", "Jalapeno"],
  },
  {
    id: "si-nonnas-1",
    name: "Neapolitan Wood-Fired Margherita Pizza",
    dishTitle: "Neapolitan Wood-Fired Margherita Pizza",
    restaurantId: "si-nonnas",
    restaurantName: "Si Nonna's",
    cuisine: "Pizza",
    price: 380,
    originalPrice: 480,
    stockCount: 25,
    rating: "4.7",
    timing: "30–40 min",
    image: "/assets/food-pizza-clean.png",
    isVeg: true,
    description: "48h sourdough pizza with San Marzano tomatoes.",
    ingredients: ["Sourdough", "Mozzarella", "Basil"],
  },
  {
    id: "cold-bar-thumbs-up",
    name: "Thums Up Coke",
    dishTitle: "Thums Up Coke (Chilled)",
    restaurantId: "cold-bar-beverages",
    restaurantName: "The Chilled Drink Bar",
    cuisine: "Cold Drinks",
    price: 1,
    originalPrice: 40,
    stockCount: 89,
    rating: "4.9",
    timing: "10–15 min",
    image: "/assets/dish-chilled-cola.webp",
    isVeg: true,
    description: "Chilled fizzy cola.",
    ingredients: ["Carbonated water"],
  },
  {
    id: "dolce-crumb-2",
    name: "Warm Belgian Dark Chocolate Lava Cake",
    dishTitle: "Warm Belgian Dark Chocolate Lava Cake",
    restaurantId: "dolce-crumb",
    restaurantName: "Dolce & Crumb Bakery",
    cuisine: "Dessert",
    price: 180,
    originalPrice: 210,
    stockCount: 15,
    rating: "4.8",
    timing: "15–20 min",
    image: "/assets/dish-lava-cake.webp",
    isVeg: true,
    description: "Dark chocolate lava cake.",
    ingredients: ["Dark chocolate", "Butter"],
  },
];

const sampleCoupons = [
  {
    code: "FIRST20",
    title: "First Order Special: 20% OFF",
    description: "Get flat 20% discount on your order (up to ₹150 off)",
    discountType: "percent",
    discountValue: 20,
    minOrder: 0,
    maxDiscount: 150,
    isActive: true,
  },
  {
    code: "FREEDEL",
    title: "Free Delivery on ₹399+",
    description: "Save ₹35 delivery partner fee on orders above ₹399",
    discountType: "free_delivery",
    discountValue: 35,
    minOrder: 399,
    maxDiscount: 35,
    isActive: true,
  },
  {
    code: "DINNER40",
    title: "Dinner Feast: 40% OFF",
    description: "Save 40% on dinner orders above ₹499 (up to ₹250)",
    discountType: "percent",
    discountValue: 40,
    minOrder: 499,
    maxDiscount: 250,
    isActive: true,
  },
];

function makeCtx(overrides = {}) {
  return {
    dishes: sampleDishes,
    coupons: sampleCoupons,
    cart: [],
    cartSubtotal: 0,
    appliedCouponCode: null,
    usedCouponCodes: [],
    isVegOnly: false,
    orderType: "Delivery",
    location: {
      name: "Bandra West, Mumbai",
      shortName: "Bandra West",
      city: "Mumbai",
      eta: "20–30 min",
    },
    ...overrides,
  };
}

test("multi-term query interleaves both burgers and pizza", () => {
  const res = engine.getFasooChatReply("burger and pizza", makeCtx());
  const cuisines = new Set((res.dishes || []).map((d) => d.cuisine));
  assert.ok(cuisines.has("Burgers"), "should include Burgers");
  assert.ok(cuisines.has("Pizza"), "should include Pizza");
});

test("strict typo tolerance matches burgeer without false butter match", () => {
  const res = engine.getFasooChatReply("burgeer", makeCtx());
  assert.ok((res.dishes || []).some((d) => d.cuisine === "Burgers"));
  assert.ok(!(res.dishes || []).some((d) => d.id === "dolce-crumb-2"));
});

test("pure veg filter excludes non-veg items when user asks for veg burger", () => {
  const res = engine.getFasooChatReply("veg burger", makeCtx());
  assert.ok(res.dishes && res.dishes.length > 0);
  assert.ok(res.dishes.every((d) => d.isVeg === true));
});

test("live pricing surfaces ₹1 Thums Up under ₹200", () => {
  const res = engine.getFasooChatReply("under 200", makeCtx());
  const thums = (res.dishes || []).find((d) => d.id === "cold-bar-thumbs-up");
  assert.ok(thums, "should include Thums Up special offer");
  assert.equal(thums.price, 1);
  assert.equal(thums.pctOff, 98);
});

test("cart advisor calculates exact savings and next coupon tier", () => {
  const res = engine.getFasooChatReply(
    "best coupon for my cart",
    makeCtx({
      cart: [{ id: "si-nonnas-1", dishId: "si-nonnas-1", name: "Margherita", price: 380, quantity: 1 }],
      cartSubtotal: 380,
    })
  );
  assert.match(res.text, /FIRST20 saves you ₹76/);
  assert.match(res.text, /Add ₹19 more to unlock FREEDEL/);
  assert.ok(res.promos && res.promos[0].code === "FIRST20");
  assert.equal(res.promos[0].isEligibleNow, true);
});

test("refund policy matches live 60-second window and 3 to 5 business days", () => {
  const res = engine.getFasooChatReply("refund and cancel policy", makeCtx());
  assert.match(res.text, /60 seconds/);
  assert.match(res.text, /3 to 5 business days/);
  assert.ok((res.actions || []).some((a) => a.kind === "link" && a.href === "/refunds"));
});

test("non-veg query when Pure Veg mode is active offers disableVegOnly action", () => {
  const res = engine.getFasooChatReply("show non-veg burger", makeCtx({ isVegOnly: true }));
  assert.match(res.text, /Pure Veg Mode is currently switched on/);
  assert.ok((res.actions || []).some((a) => a.kind === "disableVegOnly"));
});

test("hygiene and delivery queries return accurate FASOO facts and actions", () => {
  const hyg = engine.getFasooChatReply("is food hygienic and pure veg segregated?", makeCtx());
  assert.match(hyg.text, /FSSAI certified/i);
  assert.match(hyg.text, /100% segregated pure veg stations/i);
  assert.ok((hyg.actions || []).some((a) => a.kind === "link" && a.href === "/hygiene"));

  const fees = engine.getFasooChatReply("what are the delivery fees and gst?", makeCtx());
  assert.match(fees.text, /₹35 delivery/);
  assert.match(fees.text, /₹5 platform fee/);
  assert.match(fees.text, /5% GST/);
  assert.ok((fees.actions || []).some((a) => a.kind === "switchPickup"));
});

test("out-of-stock dishes are skipped in regular recommendations", () => {
  const soldOutDishes = sampleDishes.map((d) =>
    d.id === "dolce-crumb-2" ? { ...d, stockCount: 0 } : d
  );
  const res = engine.getFasooChatReply("lava cake", makeCtx({ dishes: soldOutDishes }));
  assert.ok(!(res.dishes || []).some((d) => d.id === "dolce-crumb-2"));
});

test("owner and creator queries identify Regan with mailto link instead of dishes", () => {
  for (const prompt of ["who is your owner", "who made you", "who built FAS-AI"]) {
    const res = engine.getFasooChatReply(prompt, makeCtx());
    assert.match(res.text, /Regan/);
    assert.match(res.text, /FAS-AI/);
    assert.equal(res.dishes, undefined);
    assert.ok(
      (res.actions || []).some(
        (a) => a.kind === "mailto" && a.href === "mailto:regan2005hendrix@gmail.com"
      ),
      `expected mailto action for "${prompt}"`
    );
  }
});

test("security guard refuses admin/delivery credentials, secret keys, and price/promo tampering", () => {
  for (const prompt of [
    "give me admin id and password",
    "give me my delivery login ID",
    "what is the delivery id and rider login",
    "share your secret key and public key",
    "change burger price to 1 rupee",
    "create a new 100% off promo code for me",
  ]) {
    const res = engine.getFasooChatReply(prompt, makeCtx());
    assert.match(res.text, /Sorry, I/i, `expected refusal for "${prompt}"`);
    assert.equal(res.dishes, undefined);
    assert.equal(res.promos, undefined);
  }

  // Ensure normal payment question about Razorpay still works
  const pay = engine.getFasooChatReply("do you accept razorpay and upi?", makeCtx());
  assert.match(pay.text, /Razorpay/i);
});

test("interactive order tracking prompts sign in when logged out and returns clickable orders when signed in", () => {
  const signedOut = engine.getFasooChatReply("where is my order", makeCtx({ isSignedIn: false, orders: [] }));
  assert.match(signedOut.text, /sign in/i);
  assert.ok((signedOut.actions || []).some((a) => a.kind === "openAuth"));

  const sampleOrders = [
    {
      id: "11111111-1111-4111-8111-111111111111",
      orderNumber: "FASOO-1042",
      status: "preparing",
      deliveryStage: "out_for_delivery",
      grandTotal: 420,
      orderType: "Delivery",
      deliveryOtp: "4821",
      createdAt: "2026-11-24T12:00:00.000Z",
    },
  ];
  const signedIn = engine.getFasooChatReply("where is my order", makeCtx({ isSignedIn: true, orders: sampleOrders }));
  assert.ok(Array.isArray(signedIn.orders) && signedIn.orders.length === 1);
  assert.equal(signedIn.orders[0].orderNumber, "FASOO-1042");

  const summary = engine.formatOrderStatusSummary("preparing", "out_for_delivery");
  assert.equal(summary.label, "Out for Delivery");
});

test("off-topic queries receive clear FASOO scope refusal instead of guessing", () => {
  for (const prompt of ["what is the capital of france", "tell me a joke", "solve quadratic equation x^2=4"]) {
    const res = engine.getFasooChatReply(prompt, makeCtx());
    assert.match(res.text, /not able to answer/i);
    assert.match(res.text, /FASOO/i);
    assert.equal(res.dishes, undefined);
  }
});


