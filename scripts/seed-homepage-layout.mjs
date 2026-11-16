import { createClient } from "next-sanity";

const client = createClient({
  projectId: "u8dyl1k7",
  dataset: "production",
  apiVersion: "2024-01-01",
  token: "sk8kzhDKRqcQRFY9sb7qScko81hwmKHTCkNC9gLLA3mT5Q73nAGyPa0OJoDd9JyehGHbuZjBmTJY8CLXx",
  useCdn: false,
});

async function main() {
  const existing = await client.fetch(`*[_type == "homepageLayout"][0]`);
  if (existing) {
    console.log("Homepage layout document already exists:", existing._id);
    return;
  }

  const doc = {
    _type: "homepageLayout",
    title: "Main Storefront Layout",
    sections: [
      {
        _key: "sec_banners",
        sectionId: "banners",
        enabled: true,
        customTitle: "Featured Promotions",
      },
      {
        _key: "sec_categories",
        sectionId: "categories",
        enabled: true,
        customTitle: "What are you hungry for?",
      },
      {
        _key: "sec_restaurants",
        sectionId: "restaurants",
        enabled: true,
        customTitle: "Restaurants near you",
      },
      {
        _key: "sec_curatedDishes",
        sectionId: "curatedDishes",
        enabled: true,
        customTitle: "Curated Gourmet Specials",
      },
      {
        _key: "sec_referral",
        sectionId: "referral",
        enabled: true,
        customTitle: "Refer Friends & Earn ₹150",
      },
    ],
  };

  const created = await client.create(doc);
  console.log("Created Homepage layout document in Sanity:", created._id);
}

main().catch(console.error);
