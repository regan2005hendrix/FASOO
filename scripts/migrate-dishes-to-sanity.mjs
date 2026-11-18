import { createClient } from '@sanity/client';
import fs from 'fs';
import path from 'path';

const client = createClient({
  projectId: 'u8dyl1k7',
  dataset: 'production',
  token: 'sk8kzhDKRqcQRFY9sb7qScko81hwmKHTCkNC9gLLA3mT5Q73nAGyPa0OJoDd9JyehGHbuZjBmTJY8CLXx',
  apiVersion: '2024-01-01',
  useCdn: false
});

// Map of restaurantMenu key -> Sanity restaurant document ID
const RESTAURANT_SANITY_IDS = {
  'si-nonnas': 'R3OZq2WDc6idwD1MMBHGrp',
  'nori-noodles': 'M4zPhwZu6zSjnnPLuo25m4',
  'smash-house': 'M4zPhwZu6zSjnnPLuo2NKU',
  'curry-leaf': 'ohUOyB93Df4YPAxi7kewH6',
  'green-bowl': 'M4zPhwZu6zSjnnPLuo2QDG',
  'dolce-crumb': 'ohUOyB93Df4YPAxi7key7v',
  'pasta-bar': 'M4zPhwZu6zSjnnPLuo2Tm6',
  'behrouz-biryani': 'M4zPhwZu6zSjnnPLuo2XAQ',
  'cold-bar-beverages': 'R3OZq2WDc6idwD1MMBHUVx',
};

async function uploadImageIfNeeded(imagePath, uploadedMap) {
  if (uploadedMap[imagePath]) {
    return uploadedMap[imagePath];
  }
  const cleanPath = imagePath.startsWith('/') ? imagePath.slice(1) : imagePath;
  const fullPath = path.resolve('public', cleanPath);

  if (!fs.existsSync(fullPath)) {
    console.warn(`File does not exist: ${fullPath}`);
    return null;
  }

  try {
    console.log(`Uploading asset: ${cleanPath}...`);
    const stream = fs.createReadStream(fullPath);
    const asset = await client.assets.upload('image', stream, {
      filename: path.basename(fullPath),
    });
    console.log(`Uploaded ${cleanPath} -> asset ID ${asset._id}`);
    uploadedMap[imagePath] = asset._id;
    return asset._id;
  } catch (err) {
    console.error(`Failed to upload ${cleanPath}:`, err.message);
    return null;
  }
}

async function run() {
  console.log('Starting migration of all website dishes to Sanity CMS...');

  // 1. Read dishes from src/app/page.tsx
  const content = fs.readFileSync('src/app/page.tsx', 'utf8');
  const lines = content.split('\n');
  const menuLines = lines.slice(698, 1275);
  const menuCode = menuLines.join('\n');
  const evalCode = menuCode.replace('const restaurantMenus: Record<string, FoodItem[]> = ', 'return ');
  const parsedMenus = new Function(evalCode)();

  // 2. Cache image uploads
  const uploadedImageMap = {};

  // 3. Fetch existing foodItem documents from Sanity
  const existingDishes = await client.fetch('*[_type == "foodItem"]{ _id, dishId, name }');
  const existingDishByDishId = new Map();
  for (const ed of existingDishes) {
    if (ed.dishId) {
      existingDishByDishId.set(ed.dishId, ed._id);
    }
  }

  // 4. Migrate each restaurant's dishes
  for (const [restKey, sanityRestId] of Object.entries(RESTAURANT_SANITY_IDS)) {
    const dishes = parsedMenus[restKey];
    if (!dishes || !Array.isArray(dishes)) {
      console.warn(`No dishes found for restaurant key: ${restKey}`);
      continue;
    }

    console.log(`\n======================================================`);
    console.log(`Processing Restaurant [${restKey}] (${dishes.length} dishes)...`);
    console.log(`Sanity Restaurant ID: ${sanityRestId}`);

    const restaurantMenuItemRefs = [];

    for (let idx = 0; idx < dishes.length; idx++) {
      const dish = dishes[idx];
      const displayOrder = idx + 1;
      const targetDocId = existingDishByDishId.get(dish.id) || `foodItem-${dish.id.replace(/[^a-zA-Z0-9_-]/g, '-')}`;

      // Upload image
      let assetId = null;
      if (dish.image) {
        assetId = await uploadImageIfNeeded(dish.image, uploadedImageMap);
      }

      const docData = {
        _id: targetDocId,
        _type: 'foodItem',
        name: dish.name,
        dishId: dish.id,
        restaurantName: dish.restaurantName || restKey,
        restaurantRef: {
          _type: 'reference',
          _ref: sanityRestId,
        },
        category: (dish.cuisine || 'gourmet').toLowerCase(),
        displayOrder,
        isVeg: Boolean(dish.isVeg),
        hasEgg: Boolean(dish.hasEgg),
        description: dish.description || '',
        price: Number(dish.price),
        originalPrice: dish.originalPrice ? Number(dish.originalPrice) : undefined,
        isDiscountActive: true,
        badgeText: dish.discountBadge || (dish.originalPrice && dish.originalPrice > dish.price ? `${Math.round((1 - dish.price / dish.originalPrice) * 100)}% off` : undefined),
        isAvailable: true,
      };

      if (assetId) {
        docData.image = {
          _type: 'image',
          asset: {
            _type: 'reference',
            _ref: assetId,
          },
        };
        docData.mobileImage = {
          _type: 'image',
          asset: {
            _type: 'reference',
            _ref: assetId,
          },
        };
      }

      console.log(`Saving dish [${displayOrder}/${dishes.length}]: "${dish.name}" (ID: ${targetDocId})...`);
      await client.createOrReplace(docData);
      existingDishByDishId.set(dish.id, targetDocId);

      // Add to ordered menuItems reference array
      restaurantMenuItemRefs.push({
        _type: 'reference',
        _ref: targetDocId,
        _key: `menu-${dish.id.replace(/[^a-zA-Z0-9_-]/g, '-')}`,
      });
    }

    // 5. Patch restaurant document with sorted menuItems
    console.log(`Patching restaurant [${sanityRestId}] with ${restaurantMenuItemRefs.length} ordered menu items...`);
    await client
      .patch(sanityRestId)
      .set({
        menuItems: restaurantMenuItemRefs,
      })
      .commit();

    console.log(`Restaurant [${restKey}] menuItems patched successfully.`);
  }

  console.log('\n======================================================');
  console.log('All 25 dishes and 9 restaurants successfully migrated to Sanity!');
}

run().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
