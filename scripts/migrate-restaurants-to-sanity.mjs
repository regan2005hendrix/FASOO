import { createClient } from "next-sanity";
import fs from "fs";
import path from "path";

const client = createClient({
  projectId: "u8dyl1k7",
  dataset: "production",
  apiVersion: "2024-01-01",
  token: "sk8kzhDKRqcQRFY9sb7qScko81hwmKHTCkNC9gLLA3mT5Q73nAGyPa0OJoDd9JyehGHbuZjBmTJY8CLXx",
  useCdn: false,
});

const RESTAURANTS_DATA = [
  {
    name: "Nori & Noodles",
    slug: "nori-noodles",
    dishTitle: "Signature Wok Tossed Asian Noodles",
    cuisine: "Asian",
    price: 260,
    rating: "4.6",
    ratingCount: "3K+",
    timing: "25–35 min",
    pickupTiming: "15–20 min",
    deliveryFee: "₹0 delivery",
    discountBadge: null,
    tagType: "popular",
    imageFile: "public/assets/dish-nori-clean.png",
    description: "Hand-pulled artisanal ramen tossed in savory umami sesame glaze, charred scallions, crisp bell peppers, and roasted nori flakes.",
    displayOrder: 1,
  },
  {
    name: "Si Nonna's",
    slug: "si-nonnas",
    dishTitle: "Neapolitan Wood-Fired Margherita Pizza",
    cuisine: "Pizza",
    price: 380,
    rating: "4.7",
    ratingCount: "2K+",
    timing: "30–40 min",
    pickupTiming: "20–25 min",
    deliveryFee: "₹0 delivery",
    discountBadge: "20% off",
    tagType: "popular",
    imageFile: "public/assets/food-pizza-clean.png",
    description: "48-hour fermented sourdough crust baked in a 450°C stone oven, topped with San Marzano tomato coulis, fresh fior di latte, and basil leaves.",
    displayOrder: 2,
  },
  {
    name: "Curry Leaf & Co.",
    slug: "curry-leaf",
    dishTitle: "Royal Makhani Paneer & Butter Kulcha",
    cuisine: "Indian",
    price: 320,
    rating: "4.8",
    ratingCount: "4K+",
    timing: "20–30 min",
    pickupTiming: "10–15 min",
    deliveryFee: "₹0 delivery",
    discountBadge: "40% off",
    tagType: "popular",
    imageFile: "public/assets/food-indian-clean.png",
    description: "Silky slow-simmered vine-ripened tomato gravy infused with green cardamom, kasuri methi, churned white butter, and tender cottage cheese cubes.",
    displayOrder: 3,
  },
  {
    name: "The Smash House",
    slug: "smash-patty",
    dishTitle: "Double Truffle Smash Cheeseburger",
    cuisine: "Burgers",
    price: 290,
    rating: "4.5",
    ratingCount: "1.8K+",
    timing: "25–35 min",
    pickupTiming: "15–20 min",
    deliveryFee: "₹0 delivery",
    discountBadge: null,
    tagType: "popular",
    imageFile: "public/assets/food-burger-clean.png",
    description: "Twin smashed crispy-edge patties layered with molten English cheddar, caramelized shallots, dill pickles, and black truffle smash sauce on toasted brioche.",
    displayOrder: 4,
  },
  {
    name: "Green Theory Salads",
    slug: "green-bowl",
    dishTitle: "Mediterranean Quinoa Crunch Salad Bowl",
    cuisine: "Healthy",
    price: 240,
    rating: "4.6",
    ratingCount: "1.2K+",
    timing: "20–25 min",
    pickupTiming: "10–15 min",
    deliveryFee: "₹0 delivery",
    discountBadge: null,
    tagType: "popular",
    imageFile: "public/assets/food-healthy-clean.png",
    description: "Vibrant garden bowl loaded with baby greens, tri-color organic quinoa, kalamata olives, cucumber crunch, sweet cherry tomatoes, and crumbled Greek feta.",
    displayOrder: 5,
  },
  {
    name: "Dolce & Crumb Bakery",
    slug: "dolce-cheesecake",
    dishTitle: "New York Glazed Strawberry Cheesecake",
    cuisine: "Dessert",
    price: 220,
    rating: "4.9",
    ratingCount: "3.5K+",
    timing: "20–30 min",
    pickupTiming: "10–15 min",
    deliveryFee: "₹0 delivery",
    discountBadge: "15% off",
    tagType: "popular",
    imageFile: "public/assets/food-dessert-clean.png",
    description: "Classic velvety New York baked cheesecake with buttery graham crust, glazed with handcrafted strawberry compote and crowned with a fresh strawberry.",
    displayOrder: 6,
  },
  {
    name: "Pastificio & Co.",
    slug: "pasta-bar",
    dishTitle: "Handcrafted Spaghetti Pomodoro & Basil",
    cuisine: "Pasta",
    price: 280,
    rating: "4.9",
    ratingCount: "3.2K+",
    timing: "20–30 min",
    pickupTiming: "10–15 min",
    deliveryFee: "₹0 delivery",
    discountBadge: "25% off",
    tagType: "popular",
    imageFile: "public/assets/hero-dish-clean.png",
    description: "Al dente bronze-cut Italian spaghetti smothered in slow-cooked Sicilian cherry tomato sauce, fragrant Genovese basil, garlic slivers, and aged parmigiano.",
    displayOrder: 7,
  },
  {
    name: "Royal Biryani House",
    slug: "behrouz-biryani",
    dishTitle: "Shahi Dum Gosht & Saffron Basmati Biryani",
    cuisine: "Biryani",
    price: 360,
    rating: "4.8",
    ratingCount: "4.5K+",
    timing: "25–35 min",
    pickupTiming: "15–20 min",
    deliveryFee: "₹0 delivery",
    discountBadge: "30% off",
    tagType: "popular",
    imageFile: "public/assets/food-biryani-clean.png",
    description: "Slow-cooked fragrant aged basmati rice layered with aromatic spices, caramelized onions, saffron milk and rich tender cuts in a sealed handi.",
    displayOrder: 8,
  },
  {
    name: "The Chilled Drink Bar",
    slug: "cold-bar-beverages",
    dishTitle: "Thums Up Coke (Chilled Can)",
    cuisine: "Cold Drinks",
    price: 1,
    rating: "4.9",
    ratingCount: "2.4K+",
    timing: "10–15 min",
    pickupTiming: "5–10 min",
    deliveryFee: "₹0 delivery",
    discountBadge: "Special ₹1 Offer",
    tagType: "popular",
    imageFile: "public/assets/food-colddrinks-clean.png",
    description: "Ice-cold fizzy Thums Up Coke served chilled with lemon twist. Special ₹1 real payment verification test drink.",
    displayOrder: 9,
  },
];

async function uploadImage(filePath) {
  const resolved = path.resolve(filePath);
  if (!fs.existsSync(resolved)) {
    throw new Error(`File not found: ${resolved}`);
  }
  const stream = fs.createReadStream(resolved);
  const asset = await client.assets.upload("image", stream, {
    filename: path.basename(resolved),
  });
  return asset;
}

async function migrateRestaurants() {
  console.log("=== Migrating 9 Website Restaurants to Sanity CMS ===");

  for (const r of RESTAURANTS_DATA) {
    const existing = await client.fetch(
      `*[_type == "restaurant" && (slug.current == $slug || name == $name)][0]`,
      { slug: r.slug, name: r.name }
    );

    if (existing) {
      console.log(`- Restaurant "${r.name}" already exists in Sanity, skipping.`);
      continue;
    }

    console.log(`- Uploading image for "${r.name}" (${r.imageFile})...`);
    let imageAsset = null;
    try {
      imageAsset = await uploadImage(r.imageFile);
    } catch (e) {
      console.warn(`  Warning: Could not upload image for ${r.name}: ${e.message}`);
    }

    const doc = {
      _type: "restaurant",
      name: r.name,
      slug: { _type: "slug", current: r.slug },
      dishTitle: r.dishTitle,
      cuisine: r.cuisine,
      price: r.price,
      rating: r.rating,
      ratingCount: r.ratingCount,
      timing: r.timing,
      pickupTiming: r.pickupTiming,
      deliveryFee: r.deliveryFee,
      discountBadge: r.discountBadge || undefined,
      tagType: r.tagType,
      description: r.description,
      displayOrder: r.displayOrder,
      isActive: true,
      ...(imageAsset && {
        image: {
          _type: "image",
          asset: { _type: "reference", _ref: imageAsset._id },
        },
        mobileImage: {
          _type: "image",
          asset: { _type: "reference", _ref: imageAsset._id },
        },
      }),
    };

    const created = await client.create(doc);
    console.log(`  ✓ Created restaurant "${r.name}" (_id: ${created._id})`);
  }

  console.log("\n=== Migration Completed! 9 Restaurants are now live in Sanity CMS ===");
}

migrateRestaurants().catch(console.error);
