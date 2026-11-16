import { createClient } from "next-sanity";

const client = createClient({
  projectId: "u8dyl1k7",
  dataset: "production",
  apiVersion: "2024-01-01",
  token: "sk8kzhDKRqcQRFY9sb7qScko81hwmKHTCkNC9gLLA3mT5Q73nAGyPa0OJoDd9JyehGHbuZjBmTJY8CLXx",
  useCdn: false,
});

async function main() {
  const categories = await client.fetch(`*[_type == "category"]{ _id, name, placeCount, displayOrder }`);
  console.log("Current categories in Sanity:\n", JSON.stringify(categories, null, 2));
}

main().catch(console.error);
