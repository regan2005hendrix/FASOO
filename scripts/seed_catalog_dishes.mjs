import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("Missing Supabase credentials in .env.local");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

// Map of restaurants from Supabase
const RESTAURANT_IDS = {
  "nori-noodles": "dbb5a793-77b0-4d40-a666-c7bed6c201e5",
  "si-nonnas": "e22b99ec-6100-44ee-98fb-2dfc154efa0c",
  "curry-leaf": "756cd1e3-23c6-4be1-8e1f-69d67e2234a3",
  "smash-patty": "c56ee7e2-63d2-4a92-b826-720d4f91b5c9",
  "smash-house": "c56ee7e2-63d2-4a92-b826-720d4f91b5c9",
  "green-bowl": "07c8566f-875b-4bb5-b1b3-41c6a6473630",
  "sweet-symphony": "63221884-a147-46d8-b398-69b8dd844f92",
  "pasta-perfetto": "fd00356b-5ddb-496c-b4e8-c3ff6d4c2cf9",
  "biryani-house": "2ce453aa-4849-4aae-ac17-b5bd6dbafdb1",
  "cold-drinks-bar": "53e51105-d665-4a3a-a89c-aa0d08505dbc",
};

const DISHES = [
  // Si Nonna's
  {
    slug: "si-nonnas-margherita",
    name: "Neapolitan Wood-Fired Margherita Pizza",
    dish_title: "Neapolitan Wood-Fired Margherita Pizza",
    description: "48-hour fermented sourdough crust baked in a 450°C stone oven with San Marzano tomatoes and fior di latte.",
    image_url: "/assets/food-pizza-clean.png",
    restaurant_id: RESTAURANT_IDS["si-nonnas"],
    price: 380,
    original_price: 480,
    is_veg: true,
  },
  {
    slug: "si-nonnas-focaccia",
    name: "Garlic Herb Sourdough Focaccia",
    dish_title: "Garlic Herb Sourdough Focaccia",
    description: "Warm, pillowy sourdough focaccia brushed with roasted garlic butter, rosemary sprigs, and Maldon sea salt flakes.",
    image_url: "/assets/food-pizza-clean.png",
    restaurant_id: RESTAURANT_IDS["si-nonnas"],
    price: 145,
    original_price: 180,
    is_veg: true,
  },
  {
    slug: "si-nonnas-pepperoni",
    name: "Spicy Pepperoni & Jalapeno Sourdough",
    dish_title: "Spicy Pepperoni & Jalapeno Sourdough",
    description: "Artisanal cured pepperoni slices paired with pickled hot jalapenos and smoky chili oil.",
    image_url: "/assets/food-pizza-clean.png",
    restaurant_id: RESTAURANT_IDS["si-nonnas"],
    price: 440,
    original_price: 520,
    is_veg: false,
  },
  // Nori & Noodles
  {
    slug: "nori-noodles-wok",
    name: "Signature Wok Tossed Asian Noodles",
    dish_title: "Signature Wok Tossed Asian Noodles",
    description: "Hand-pulled artisanal ramen tossed in savory umami sesame glaze, charred scallions, and roasted nori flakes.",
    image_url: "/assets/dish-nori-clean.png",
    restaurant_id: RESTAURANT_IDS["nori-noodles"],
    price: 260,
    original_price: 320,
    is_veg: true,
  },
  {
    slug: "nori-noodles-dimsum",
    name: "Steamed Edamame & Truffle Dim Sum (6 pcs)",
    dish_title: "Steamed Edamame & Truffle Dim Sum",
    description: "Translucent crystal dumplings stuffed with crushed sweet edamame and delicate white truffle oil.",
    image_url: "/assets/dish-nori-clean.png",
    restaurant_id: RESTAURANT_IDS["nori-noodles"],
    price: 195,
    original_price: 240,
    is_veg: true,
  },
  {
    slug: "nori-noodles-teriyaki",
    name: "Spicy Teriyaki Glazed Chicken Noodles",
    dish_title: "Spicy Teriyaki Glazed Chicken Noodles",
    description: "Tender shredded chicken glazed in house dark teriyaki sauce with wok-seared Asian greens.",
    image_url: "/assets/dish-nori-clean.png",
    restaurant_id: RESTAURANT_IDS["nori-noodles"],
    price: 295,
    original_price: 360,
    is_veg: false,
  },
  // The Smash House
  {
    slug: "smash-saucy-fries",
    name: "Peri Peri Loaded Saucy Fries",
    dish_title: "Saucy Fries",
    description: "Crispy French Fries, Loads of Cheese, Yum! Tossed in spicy peri peri seasoning.",
    image_url: "/assets/food-burger-clean.png",
    restaurant_id: RESTAURANT_IDS["smash-patty"],
    price: 145,
    original_price: 190,
    is_veg: true,
  },
  {
    slug: "smash-truffle-burger",
    name: "Double Truffle Smash Cheeseburger",
    dish_title: "Double Truffle Smash Cheeseburger",
    description: "Twin smashed crispy-edge patties layered with molten English cheddar, caramelized shallots, and black truffle sauce.",
    image_url: "/assets/food-burger-clean.png",
    restaurant_id: RESTAURANT_IDS["smash-patty"],
    price: 290,
    original_price: 350,
    is_veg: false,
  },
  {
    slug: "smash-paneer-burger",
    name: "Crispy Paneer & Jalapeno Burger",
    dish_title: "Crispy Paneer & Jalapeno Burger",
    description: "Thick panko-crusted cottage cheese patty topped with pickled jalapenos, iceberg shred, and smoked chipotle mayo.",
    image_url: "/assets/food-burger-clean.png",
    restaurant_id: RESTAURANT_IDS["smash-patty"],
    price: 240,
    original_price: 290,
    is_veg: true,
  },
  // Curry Leaf & Co.
  {
    slug: "curry-leaf-makhani",
    name: "Royal Makhani Paneer & Butter Naan",
    dish_title: "Royal Makhani Paneer & Butter Garlic Naan",
    description: "Silky slow-simmered vine-ripened tomato gravy infused with white butter, kasuri methi, and char-grilled paneer tikka.",
    image_url: "/assets/food-indian-clean.png",
    restaurant_id: RESTAURANT_IDS["curry-leaf"],
    price: 320,
    original_price: 380,
    is_veg: true,
  },
  {
    slug: "curry-leaf-dal",
    name: "Dal Makhani Charcoal Slow-Cooked",
    dish_title: "Dal Makhani Charcoal Slow-Cooked",
    description: "Black lentils slow-cooked overnight for 16 hours over charcoal embers with fresh cream and churned butter.",
    image_url: "/assets/food-indian-clean.png",
    restaurant_id: RESTAURANT_IDS["curry-leaf"],
    price: 240,
    original_price: 290,
    is_veg: true,
  },
  {
    slug: "curry-leaf-biryani",
    name: "Dum Gosht Biryani with Mirchi Salan",
    dish_title: "Dum Gosht Biryani with Mirchi Salan",
    description: "Fragrant long-grain aged basmati rice layered with spiced tender cuts, saffron milk, and caramelized onions.",
    image_url: "/assets/food-indian-clean.png",
    restaurant_id: RESTAURANT_IDS["curry-leaf"],
    price: 360,
    original_price: 440,
    is_veg: false,
  },
  // Green Theory Salads
  {
    slug: "green-theory-quinoa",
    name: "Mediterranean Quinoa Crunch Salad Bowl",
    dish_title: "Mediterranean Quinoa Crunch Salad Bowl",
    description: "Vibrant garden bowl loaded with baby greens, tri-color organic quinoa, kalamata olives, cucumber crunch, and Greek feta.",
    image_url: "/assets/food-healthy-clean.png",
    restaurant_id: RESTAURANT_IDS["green-bowl"],
    price: 240,
    original_price: 280,
    is_veg: true,
  },
  // Dolce & Crumb Bakery / Sweet Symphony
  {
    slug: "sweet-symphony-cheesecake",
    name: "New York Glazed Strawberry Cheesecake",
    dish_title: "New York Glazed Strawberry Cheesecake",
    description: "Dense and velvety Philadelphia-style cream cheese filling on buttered graham crust with wild strawberry compote.",
    image_url: "/assets/food-dessert-clean.png",
    restaurant_id: RESTAURANT_IDS["sweet-symphony"],
    price: 220,
    original_price: 260,
    is_veg: true,
  },
  // Pasta Perfetto
  {
    slug: "pasta-perfetto-spaghetti",
    name: "Chef's Spaghetti Special",
    dish_title: "Chef's Spaghetti Special",
    description: "Handmade artisanal bronze-cut spaghetti tossed in cold-pressed olive oil, roasted garlic chips, and grated Grana Padano.",
    image_url: "/assets/food-pasta-clean.png",
    restaurant_id: RESTAURANT_IDS["pasta-perfetto"],
    price: 310,
    original_price: 380,
    is_veg: true,
  },
];

async function main() {
  console.log("Seeding catalog dishes into Supabase menu_items...");
  for (const dish of DISHES) {
    const { data: existing } = await supabase
      .from("menu_items")
      .select("id")
      .eq("slug", dish.slug)
      .maybeSingle();

    if (existing) {
      await supabase
        .from("menu_items")
        .update({
          name: dish.name,
          dish_title: dish.dish_title,
          description: dish.description,
          image_url: dish.image_url,
          price: dish.price,
          original_price: dish.original_price,
          restaurant_id: dish.restaurant_id,
          is_available: true,
        })
        .eq("id", existing.id);
      console.log(`Updated dish: ${dish.name} (₹${dish.price})`);
    } else {
      const { error } = await supabase
        .from("menu_items")
        .insert({
          ...dish,
          is_available: true,
        });
      if (error) {
        console.error(`Error inserting ${dish.name}:`, error.message);
      } else {
        console.log(`Inserted dish: ${dish.name} (₹${dish.price})`);
      }
    }
  }
  console.log("Seeding complete!");
}

main().catch(console.error);
