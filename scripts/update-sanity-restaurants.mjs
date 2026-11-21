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

// Map of restaurant slugs to Sanity IDs
const RESTAURANT_CONFIG = {
  'si-nonnas': {
    id: 'R3OZq2WDc6idwD1MMBHGrp',
    imagePrefix: 'si-nonnas',
    description: 'Authentic artisanal Neapolitan pizzeria crafting 48-hour fermented sourdough crusts in traditional stone ovens.',
  },
  'nori-noodles': {
    id: 'M4zPhwZu6zSjnnPLuo25m4',
    imagePrefix: 'nori-noodles',
    description: 'Contemporary Tokyo craft ramen & dim sum bar serving hand-pulled noodles and slow-simmered rich broths.',
  },
  'smash-patty': {
    id: 'M4zPhwZu6zSjnnPLuo2NKU',
    imagePrefix: 'smash-house',
    description: 'Urban craft burger joint specializing in crispy lacy-edge smashed patties, molten cheddar, and toasted brioche.',
  },
  'curry-leaf': {
    id: 'ohUOyB93Df4YPAxi7kewH6',
    imagePrefix: 'curry-leaf',
    description: 'Royal Indian heritage kitchen known for charcoal-simmered malai gravies, slow-cooked dal, and tandoori naans.',
  },
  'green-bowl': {
    id: 'M4zPhwZu6zSjnnPLuo2QDG',
    imagePrefix: 'green-bowl',
    description: 'Clean botanic salad bar & wellness kitchen crafting vibrant superfood bowls, organic quinoa, and fresh greens.',
  },
  'dolce-cheesecake': {
    id: 'ohUOyB93Df4YPAxi7key7v',
    imagePrefix: 'dolce-crumb',
    description: 'Boutique Parisian patisserie and dessert studio creating velvety New York cheesecakes and warm dark lava cakes.',
  },
  'pasta-bar': {
    id: 'M4zPhwZu6zSjnnPLuo2Tm6',
    imagePrefix: 'pasta-bar',
    description: 'Artisanal handmade fresh pasta laboratory serving bronze-extruded fettuccine, slow-cooked pomodoro, and truffle alfredo.',
  },
  'behrouz-biryani': {
    id: 'M4zPhwZu6zSjnnPLuo2XAQ',
    imagePrefix: 'behrouz-biryani',
    description: 'Imperial Mughal royal banquet house slow-cooking fragrant long-grain basmati biryanis with saffron and royal spices.',
  },
  'cold-bar-beverages': {
    id: 'R3OZq2WDc6idwD1MMBHUVx',
    imagePrefix: 'cold-bar-beverages',
    description: 'Craft cold beverage & botanical cooler lounge serving fresh fruit smoothies, zesty mojitos, and roasted cold brews.',
  },
};

async function uploadAsset(filePath) {
  const stream = fs.createReadStream(filePath);
  const asset = await client.assets.upload('image', stream, {
    filename: path.basename(filePath),
  });
  return asset._id;
}

async function run() {
  console.log('Uploading new restaurant brand images and updating Sanity restaurants...');

  for (const [slug, cfg] of Object.entries(RESTAURANT_CONFIG)) {
    console.log(`\nUpdating restaurant [${slug}] (Sanity ID: ${cfg.id})...`);

    const desktopImgPath = path.resolve('public', 'assets', 'restaurants', `${cfg.imagePrefix}-desktop.png`);
    const mobileImgPath = path.resolve('public', 'assets', 'restaurants', `${cfg.imagePrefix}-mobile.png`);

    console.log(`Uploading desktop image: ${desktopImgPath}...`);
    const desktopAssetId = await uploadAsset(desktopImgPath);

    console.log(`Uploading mobile image: ${mobileImgPath}...`);
    const mobileAssetId = await uploadAsset(mobileImgPath);

    console.log(`Patching restaurant ${cfg.id}: removing dishTitle, removing menuItems, updating images & description...`);
    await client
      .patch(cfg.id)
      .set({
        image: {
          _type: 'image',
          asset: {
            _type: 'reference',
            _ref: desktopAssetId,
          },
        },
        mobileImage: {
          _type: 'image',
          asset: {
            _type: 'reference',
            _ref: mobileAssetId,
          },
        },
        description: cfg.description,
      })
      .unset(['dishTitle', 'menuItems'])
      .commit();

    console.log(`Successfully updated [${slug}]!`);
  }

  console.log('\nAll 9 Sanity restaurants successfully updated with new restaurant images and dish linking removed!');
}

run().catch(console.error);
