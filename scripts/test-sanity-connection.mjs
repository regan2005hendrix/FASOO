import { createClient } from "next-sanity";

const client = createClient({
  projectId: "u8dyl1k7",
  dataset: "production",
  apiVersion: "2024-01-01",
  token: "sk8kzhDKRqcQRFY9sb7qScko81hwmKHTCkNC9gLLA3mT5Q73nAGyPa0OJoDd9JyehGHbuZjBmTJY8CLXx",
  useCdn: false,
});

async function main() {
  const banners = await client.fetch(`*[_type == "banner"]{ _id, title }`);
  console.log("Current banners in Sanity:", banners);

  const categories = await client.fetch(`*[_type == "category"]{ _id, name }`);
  console.log("Current categories in Sanity:", categories);

  const dishes = await client.fetch(`*[_type == "dishHighlight"]{ _id, dishTitle }`);
  console.log("Current dishes in Sanity:", dishes);
}

main().catch(console.error);
