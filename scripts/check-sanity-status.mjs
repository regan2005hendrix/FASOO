import { createClient } from '@sanity/client';

const client = createClient({
  projectId: 'u8dyl1k7',
  dataset: 'production',
  token: 'sk8kzhDKRqcQRFY9sb7qScko81hwmKHTCkNC9gLLA3mT5Q73nAGyPa0OJoDd9JyehGHbuZjBmTJY8CLXx',
  apiVersion: '2024-01-01',
  useCdn: false
});

async function run() {
  const restaurants = await client.fetch('*[_type == "restaurant"]{ _id, name, slug, cuisine, "imageUrl": image.asset->url, "mobileImageUrl": mobileImage.asset->url, dishTitle }');
  console.log('Sanity Restaurants details:');
  for (const r of restaurants) {
    console.log(`- [${r.name}] (slug: ${r.slug?.current}) | dishTitle: "${r.dishTitle}" | img: ${r.imageUrl}`);
  }
}

run().catch(console.error);
