import { createClient } from '@sanity/client';

const client = createClient({
  projectId: 'u8dyl1k7',
  dataset: 'production',
  token: 'sk8kzhDKRqcQRFY9sb7qScko81hwmKHTCkNC9gLLA3mT5Q73nAGyPa0OJoDd9JyehGHbuZjBmTJY8CLXx',
  apiVersion: '2024-01-01',
  useCdn: false
});

async function run() {
  const restaurants = await client.fetch('*[_type == "restaurant"]{ _id, name, slug, "menuCount": count(menuItems) }');
  console.log('Sanity Restaurants (count ' + restaurants.length + '):');
  for (const r of restaurants) {
    console.log(`- ${r._id}: ${r.name} (slug: ${r.slug?.current}, menuCount: ${r.menuCount})`);
  }

  const dishes = await client.fetch('*[_type == "foodItem"]{ _id, name, dishId, restaurantName, price }');
  console.log('\nSanity Dishes (count ' + dishes.length + '):');
  for (const d of dishes) {
    console.log(`- ${d._id}: ${d.name} (dishId: ${d.dishId}, restaurant: ${d.restaurantName})`);
  }
}

run().catch(console.error);
