export const BASE_URL = "https://fasoofood.vercel.app";

export interface BreadcrumbItem {
  name: string;
  url: string;
}

export function getOrganizationSchema() {
  return {
    "@type": "Organization",
    "@id": `${BASE_URL}/#organization`,
    name: "FASOO Food Technologies Pvt Ltd",
    alternateName: "FASOO",
    url: BASE_URL,
    logo: `${BASE_URL}/assets/hero-banner-perfect.png`,
    description: "FASOO is an on-demand food delivery platform connecting food lovers with artisanal cloud kitchens and gourmet restaurants across Mumbai.",
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer support",
      areaServed: "IN",
      availableLanguage: ["en", "hi"],
    },
  };
}

export function getWebSiteSchema() {
  return {
    "@type": "WebSite",
    "@id": `${BASE_URL}/#website`,
    url: BASE_URL,
    name: "FASOO",
    description: "Handcrafted gourmet food delivered hot from top cloud kitchens.",
    publisher: {
      "@id": `${BASE_URL}/#organization`,
    },
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${BASE_URL}/?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

// Authentic restaurants and menu items matching FASOO catalog
export const ACCURATE_RESTAURANTS = [
  {
    id: "nori-noodles",
    name: "Nori & Noodles",
    cuisine: "Asian",
    dishTitle: "Signature Wok Tossed Asian Noodles",
    price: 260,
    rating: "4.6",
    ratingCount: 3000,
    image: "/assets/dish-nori-clean.png",
    isVeg: true,
    description: "Hand-pulled artisanal ramen tossed in savory umami sesame glaze, charred scallions, crisp bell peppers, and roasted nori flakes.",
  },
  {
    id: "si-nonnas",
    name: "Si Nonna's",
    cuisine: "Italian",
    dishTitle: "Neapolitan Wood-Fired Margherita Pizza",
    price: 380,
    rating: "4.7",
    ratingCount: 2000,
    image: "/assets/food-pizza-clean.png",
    isVeg: true,
    description: "48-hour fermented sourdough crust baked in a 450°C stone oven, topped with San Marzano tomato coulis, fresh fior di latte, and basil leaves.",
  },
  {
    id: "curry-leaf",
    name: "Curry Leaf & Co.",
    cuisine: "Indian",
    dishTitle: "Royal Makhani Paneer & Butter Kulcha",
    price: 320,
    rating: "4.8",
    ratingCount: 4000,
    image: "/assets/food-indian-clean.png",
    isVeg: true,
    description: "Silky slow-simmered vine-ripened tomato gravy infused with green cardamom, kasuri methi, churned white butter, and tender cottage cheese cubes.",
  },
  {
    id: "smash-patty",
    name: "The Smash House",
    cuisine: "American",
    dishTitle: "Double Truffle Smash Cheeseburger",
    price: 290,
    rating: "4.5",
    ratingCount: 1800,
    image: "/assets/food-burger-clean.png",
    isVeg: false,
    description: "Twin smashed crispy-edge patties layered with molten English cheddar, caramelized shallots, dill pickles, and black truffle smash sauce on toasted brioche.",
  },
  {
    id: "green-bowl",
    name: "Green Theory Salads",
    cuisine: "Healthy",
    dishTitle: "Mediterranean Quinoa Crunch Salad Bowl",
    price: 240,
    rating: "4.6",
    ratingCount: 1200,
    image: "/assets/food-healthy-clean.png",
    isVeg: true,
    description: "Vibrant garden bowl loaded with baby greens, tri-color organic quinoa, kalamata olives, cucumber crunch, sweet cherry tomatoes, and crumbled Greek feta.",
  },
  {
    id: "dolce-cheesecake",
    name: "Dolce & Crumb Bakery",
    cuisine: "Dessert",
    dishTitle: "New York Glazed Strawberry Cheesecake",
    price: 220,
    rating: "4.9",
    ratingCount: 3500,
    image: "/assets/food-dessert-clean.png",
    isVeg: true,
    description: "Classic velvety New York baked cheesecake with buttery graham crust, glazed with handcrafted strawberry compote and crowned with a fresh strawberry.",
  },
  {
    id: "pasta-bar",
    name: "Pastificio & Co.",
    cuisine: "Italian",
    dishTitle: "Handcrafted Spaghetti Pomodoro & Basil",
    price: 280,
    rating: "4.9",
    ratingCount: 3200,
    image: "/assets/hero-dish-clean.png",
    isVeg: true,
    description: "Al dente bronze-cut Italian spaghetti smothered in slow-cooked Sicilian cherry tomato sauce, fragrant Genovese basil, garlic slivers, and aged parmigiano.",
  },
  {
    id: "behrouz-biryani",
    name: "Royal Biryani House",
    cuisine: "Biryani",
    dishTitle: "Shahi Dum Gosht & Saffron Basmati Biryani",
    price: 360,
    rating: "4.8",
    ratingCount: 4500,
    image: "/assets/food-biryani-clean.png",
    isVeg: false,
    description: "Slow-cooked fragrant aged basmati rice layered with aromatic spices, caramelized onions, saffron milk and rich tender cuts in a sealed handi.",
  },
  {
    id: "cold-bar-beverages",
    name: "The Chilled Drink Bar",
    cuisine: "Cold Drinks",
    dishTitle: "Fresh Alphonso Mango & Mint Cooler",
    price: 160,
    rating: "4.7",
    ratingCount: 2100,
    image: "/assets/food-colddrinks-clean.png",
    isVeg: true,
    description: "Thick hand-churned Ratnagiri Alphonso mango pulp blended with chilled cream, mint, and crushed mountain ice cubes.",
  },
];

export function getRestaurantAndMenuSchemas() {
  return ACCURATE_RESTAURANTS.map((rest) => ({
    "@type": "Restaurant",
    "@id": `${BASE_URL}/#restaurant-${rest.id}`,
    name: rest.name,
    image: `${BASE_URL}${rest.image}`,
    servesCuisine: rest.cuisine,
    priceRange: "₹₹",
    address: {
      "@type": "PostalAddress",
      addressLocality: "Bandra West, Mumbai",
      addressRegion: "Maharashtra",
      addressCountry: "IN",
    },
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: rest.rating,
      bestRating: "5",
      reviewCount: rest.ratingCount,
    },
    hasMenu: {
      "@type": "Menu",
      "@id": `${BASE_URL}/#menu-${rest.id}`,
      name: `${rest.name} Menu`,
      hasMenuItem: [
        {
          "@type": "MenuItem",
          name: rest.dishTitle,
          description: rest.description,
          image: `${BASE_URL}${rest.image}`,
          ...(rest.isVeg ? { suitableForDiet: "https://schema.org/VegetarianDiet" } : {}),
          offers: {
            "@type": "Offer",
            price: rest.price,
            priceCurrency: "INR",
            availability: "https://schema.org/InStock",
          },
        },
      ],
    },
  }));
}

export function getRootGraphSchema() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      getOrganizationSchema(),
      getWebSiteSchema(),
      ...getRestaurantAndMenuSchemas(),
    ],
  };
}

export function getBreadcrumbSchema(items: BreadcrumbItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: `${BASE_URL}${item.url.startsWith("/") ? item.url : `/${item.url}`}`,
    })),
  };
}

