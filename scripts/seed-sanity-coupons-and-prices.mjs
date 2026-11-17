import { createClient } from "next-sanity";

const client = createClient({
  projectId: "u8dyl1k7",
  dataset: "production",
  apiVersion: "2024-01-01",
  token: "sk8kzhDKRqcQRFY9sb7qScko81hwmKHTCkNC9gLLA3mT5Q73nAGyPa0OJoDd9JyehGHbuZjBmTJY8CLXx",
  useCdn: false,
});

// 1. ALL EXISTING WEBSITE COUPONS TO MIGRATE INTO CMS
const EXISTING_COUPONS = [
  {
    code: "DINNER40",
    title: "Dinner Feast: 40% OFF",
    description: "Save 40% on dinner orders above ₹499 (up to ₹250)",
    discountType: "percent",
    discountValue: 40,
    minOrder: 499,
    maxDiscount: 250,
    isActive: true,
    badgeText: "40% OFF",
    validityType: "always",
    isSingleUsePerUser: true,
  },
  {
    code: "FIRST20",
    title: "First Order Special: 20% OFF",
    description: "Get flat 20% discount on your order (up to ₹150 off)",
    discountType: "percent",
    discountValue: 20,
    minOrder: 0,
    maxDiscount: 150,
    isActive: true,
    badgeText: "FIRST ORDER",
    validityType: "always",
    isSingleUsePerUser: true,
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
    badgeText: "FREE DELIVERY",
    validityType: "always",
    isSingleUsePerUser: false,
  },
  {
    code: "FAMILY500",
    title: "Family Feast Combo: Flat ₹500 OFF",
    description: "Flat ₹500 off on gourmet family meals and multi-dish combos above ₹1499",
    discountType: "flat",
    discountValue: 500,
    minOrder: 1499,
    maxDiscount: 500,
    isActive: true,
    badgeText: "FLAT ₹500",
    validityType: "always",
    isSingleUsePerUser: true,
  },
  {
    code: "FASOO100",
    title: "Gourmet Welcome: Flat ₹100 OFF",
    description: "Flat ₹100 discount on orders above ₹599",
    discountType: "flat",
    discountValue: 100,
    minOrder: 599,
    maxDiscount: 100,
    isActive: true,
    badgeText: "FLAT ₹100",
    validityType: "always",
    isSingleUsePerUser: true,
  },
];

// 2. CORE MENU ITEMS FOR PRICING & TIMED DISCOUNTS
const FOOD_ITEMS_TO_SEED = [
  {
    dishId: "si-nonnas-1",
    name: "Neapolitan Wood-Fired Margherita Pizza",
    restaurantName: "Si Nonna's",
    category: "pizza",
    price: 380,
    originalPrice: 480,
    isDiscountActive: true,
    discountDurationType: "always",
    badgeText: "SAVE ₹100",
    isAvailable: true,
  },
  {
    dishId: "smash-house-2",
    name: "Double Truffle Smash Cheeseburger",
    restaurantName: "The Smash House",
    category: "burgers",
    price: 290,
    originalPrice: 350,
    isDiscountActive: true,
    discountDurationType: "always",
    badgeText: "SAVE ₹60",
    isAvailable: true,
  },
  {
    dishId: "curry-leaf-1",
    name: "Royal Makhani Paneer & Butter Naan",
    restaurantName: "Curry Leaf & Co.",
    category: "indian",
    price: 320,
    originalPrice: 390,
    isDiscountActive: true,
    discountDurationType: "always",
    badgeText: "CHEF SPECIAL",
    isAvailable: true,
  },
  {
    dishId: "nori-noodles",
    name: "Signature Wok Tossed Asian Noodles",
    restaurantName: "Nori & Noodles",
    category: "asian",
    price: 260,
    originalPrice: 320,
    isDiscountActive: true,
    discountDurationType: "always",
    badgeText: "POPULAR",
    isAvailable: true,
  },
  {
    dishId: "smash-house-1",
    name: "Peri Peri Loaded Saucy Fries",
    restaurantName: "The Smash House",
    category: "burgers",
    price: 145,
    originalPrice: 190,
    isDiscountActive: true,
    discountDurationType: "always",
    badgeText: "SNACK SPECIAL",
    isAvailable: true,
  },
  {
    dishId: "smash-house-3",
    name: "Crispy Paneer & Jalapeno Burger",
    restaurantName: "The Smash House",
    category: "burgers",
    price: 240,
    originalPrice: 290,
    isDiscountActive: true,
    discountDurationType: "always",
    badgeText: "BESTSELLER",
    isAvailable: true,
  },
  {
    dishId: "green-bowl",
    name: "Mediterranean Avocado & Quinoa Bowl",
    restaurantName: "Green Theory Salads",
    category: "healthy",
    price: 240,
    originalPrice: 295,
    isDiscountActive: true,
    discountDurationType: "always",
    badgeText: "FITNESS CHOICE",
    isAvailable: true,
  },
  {
    dishId: "dolce-cheesecake",
    name: "New York Wild Blueberry Cheesecake",
    restaurantName: "Dolce & Crumb Bakery",
    category: "dessert",
    price: 220,
    originalPrice: 280,
    isDiscountActive: true,
    discountDurationType: "always",
    badgeText: "GOURMET DESSERT",
    isAvailable: true,
  },
  {
    dishId: "behrouz-biryani",
    name: "Subz-e-Biryani with Dum Saffron Rice",
    restaurantName: "Royal Biryani House",
    category: "biryani",
    price: 360,
    originalPrice: 420,
    isDiscountActive: true,
    discountDurationType: "always",
    badgeText: "ROYAL FEAST",
    isAvailable: true,
  },
];

async function main() {
  console.log("--- MIGRATING EXISTING COUPONS TO SANITY CMS ---");
  for (const c of EXISTING_COUPONS) {
    const existing = await client.fetch(
      `*[_type == "coupon" && code == $code][0]`,
      { code: c.code }
    );

    if (existing) {
      console.log(`Coupon ${c.code} already exists in Sanity (${existing._id}). Skipping.`);
    } else {
      const created = await client.create({
        _type: "coupon",
        ...c,
      });
      console.log(`Created coupon ${c.code} in Sanity with ID: ${created._id}`);
    }
  }

  console.log("\n--- SEEDING MENU FOOD ITEMS & PRICING TO SANITY CMS ---");
  for (const item of FOOD_ITEMS_TO_SEED) {
    const existing = await client.fetch(
      `*[_type == "foodItem" && dishId == $dishId][0]`,
      { dishId: item.dishId }
    );

    if (existing) {
      console.log(`Food item ${item.name} (${item.dishId}) already exists in Sanity. Skipping.`);
    } else {
      const created = await client.create({
        _type: "foodItem",
        ...item,
      });
      console.log(`Created foodItem ${item.name} in Sanity with ID: ${created._id}`);
    }
  }

  console.log("\nMigration & Seeding completed successfully!");
}

main().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
