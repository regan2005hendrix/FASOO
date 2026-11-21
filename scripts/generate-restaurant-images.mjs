import fs from 'fs';
import path from 'path';
import sharp from 'sharp';

const outputDir = path.resolve('public', 'assets', 'restaurants');
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

const restaurants = [
  {
    id: 'si-nonnas',
    name: "SI NONNA'S",
    subline: 'Artisanal Neapolitan Pizzeria & Trattoria',
    tagline: 'Stone Oven Fermented Sourdough Crusts',
    primaryColor: '#8B1E1E',
    secondaryColor: '#E65100',
    accentColor: '#4E8752',
    bgGradient: ['#2A0808', '#4A1212', '#1A0505'],
    decorIcon: `<circle cx="400" cy="180" r="70" fill="#3D0F0F" stroke="#E65100" stroke-width="4"/><path d="M400 130 L435 225 L365 225 Z" fill="#E65100" opacity="0.9"/><circle cx="400" cy="175" r="12" fill="#FFE082"/><circle cx="385" cy="200" r="10" fill="#FFE082"/><circle cx="415" cy="200" r="10" fill="#FFE082"/>`,
    badgeText: 'NAPOLI HERITAGE',
  },
  {
    id: 'nori-noodles',
    name: 'NORI & NOODLES',
    subline: 'Tokyo Craft Ramen & Artisanal Dim Sum',
    tagline: 'Hand-Pulled Noodles & Slow-Simmered Broths',
    primaryColor: '#D32F2F',
    secondaryColor: '#FF6F00',
    accentColor: '#00E5FF',
    bgGradient: ['#0F111A', '#1A1E2E', '#0A0B12'],
    decorIcon: `<circle cx="400" cy="180" r="70" fill="#141824" stroke="#D32F2F" stroke-width="4"/><path d="M350 170 Q400 230 450 170" stroke="#FFE082" stroke-width="12" fill="none" stroke-linecap="round"/><line x1="360" y1="140" x2="440" y2="155" stroke="#D32F2F" stroke-width="6" stroke-linecap="round"/><line x1="365" y1="130" x2="445" y2="145" stroke="#FFE082" stroke-width="4" stroke-linecap="round"/>`,
    badgeText: 'HAND-PULLED DAILY',
  },
  {
    id: 'smash-house',
    name: 'THE SMASH HOUSE',
    subline: 'Urban Craft Burger Joint & Smashed Patties',
    tagline: 'Lacy Edges, Molten Cheddar & Brioche Buns',
    primaryColor: '#FF8F00',
    secondaryColor: '#FF3D00',
    accentColor: '#CCFF00',
    bgGradient: ['#1A1006', '#2E1A0A', '#0D0803'],
    decorIcon: `<circle cx="400" cy="180" r="70" fill="#241508" stroke="#FF8F00" stroke-width="4"/><rect x="350" y="150" width="100" height="20" rx="10" fill="#FFA000"/><rect x="345" y="175" width="110" height="15" rx="4" fill="#5D4037"/><rect x="348" y="195" width="104" height="18" rx="6" fill="#FFC107"/><rect x="350" y="218" width="100" height="14" rx="7" fill="#FFA000"/>`,
    badgeText: 'PRIME SMASH CRAFT',
  },
  {
    id: 'curry-leaf',
    name: 'CURRY LEAF & CO.',
    subline: 'Royal Indian Heritage Kitchen & Tandoor',
    tagline: 'Slow-Simmered Malai Gravies & Butter Naans',
    primaryColor: '#FF6D00',
    secondaryColor: '#FFD600',
    accentColor: '#2E7D32',
    bgGradient: ['#1C0E03', '#331A05', '#100802'],
    decorIcon: `<circle cx="400" cy="180" r="70" fill="#241304" stroke="#FFD600" stroke-width="4"/><path d="M400 130 C430 160 435 210 400 230 C365 210 370 160 400 130 Z" fill="#2E7D32"/><line x1="400" y1="135" x2="400" y2="225" stroke="#81C784" stroke-width="3"/><circle cx="400" cy="180" r="6" fill="#FFD600"/>`,
    badgeText: 'HERITAGE RECIPES',
  },
  {
    id: 'green-bowl',
    name: 'GREEN THEORY SALADS',
    subline: 'Organic Botanic Bowls & Fresh Kitchen',
    tagline: 'Tri-Color Quinoa, Greek Feta & Cold-Pressed Dressings',
    primaryColor: '#2E7D32',
    secondaryColor: '#7CB342',
    accentColor: '#00E676',
    bgGradient: ['#0A1A0C', '#132E16', '#060F07'],
    decorIcon: `<circle cx="400" cy="180" r="70" fill="#0E2111" stroke="#7CB342" stroke-width="4"/><path d="M370 150 C370 150 430 155 425 215 C365 215 370 150 370 150 Z" fill="#4CAF50"/><path d="M430 165 C430 165 385 170 390 220 C440 220 430 165 430 165 Z" fill="#81C784" opacity="0.8"/>`,
    badgeText: 'FARM TO BOWL',
  },
  {
    id: 'dolce-crumb',
    name: 'DOLCE & CRUMB BAKERY',
    subline: 'Artisan Parisian Patisserie & Dessert Studio',
    tagline: 'Velvety New York Cheesecakes & Warm Dark Lava Cakes',
    primaryColor: '#C2185B',
    secondaryColor: '#F06292',
    accentColor: '#FFD54F',
    bgGradient: ['#1F0813', '#360F22', '#12040B'],
    decorIcon: `<circle cx="400" cy="180" r="70" fill="#290B1A" stroke="#F06292" stroke-width="4"/><path d="M360 215 L440 215 L430 170 L370 170 Z" fill="#FFD54F"/><path d="M365 170 C365 145 435 145 435 170 Z" fill="#F06292"/><circle cx="400" cy="140" r="10" fill="#C2185B"/>`,
    badgeText: 'PARISIAN PATISSERIE',
  },
  {
    id: 'pasta-bar',
    name: 'PASTIFICIO & CO.',
    subline: 'Artisanal Handmade Italian Pasta Bar',
    tagline: 'Bronze-Extruded Fettuccine, Pomodoro & Truffle Alfredo',
    primaryColor: '#E65100',
    secondaryColor: '#FFB300',
    accentColor: '#C62828',
    bgGradient: ['#1C1004', '#331F0A', '#100902'],
    decorIcon: `<circle cx="400" cy="180" r="70" fill="#241607" stroke="#FFB300" stroke-width="4"/><path d="M360 175 Q400 130 440 175 Q400 220 360 175" fill="none" stroke="#FFB300" stroke-width="8"/><path d="M375 160 Q400 200 425 160" fill="none" stroke="#FFE082" stroke-width="6"/>`,
    badgeText: 'HAND-ROLLED FRESH',
  },
  {
    id: 'behrouz-biryani',
    name: 'ROYAL BIRYANI HOUSE',
    subline: 'Imperial Dum Basmati & Royal Awadhi Feasts',
    tagline: 'Slow-Cooked Dum Handis Infused with Saffron & Spices',
    primaryColor: '#FFB300',
    secondaryColor: '#FF8F00',
    accentColor: '#4A148C',
    bgGradient: ['#120B1C', '#231536', '#0A0610'],
    decorIcon: `<circle cx="400" cy="180" r="70" fill="#1B102B" stroke="#FFB300" stroke-width="4"/><path d="M360 215 L440 215 C440 180 360 180 360 215 Z" fill="#FFB300"/><circle cx="400" cy="165" r="12" fill="#FFD54F"/><line x1="390" y1="150" x2="410" y2="150" stroke="#FFD54F" stroke-width="4"/>`,
    badgeText: 'ROYAL DUM CRAFT',
  },
  {
    id: 'cold-bar-beverages',
    name: 'THE CHILLED DRINK BAR',
    subline: 'Cold Brews, Botanical Coolers & Shakes',
    tagline: 'Fresh Alphonso Smoothies, Mojitos & Nitro Brews',
    primaryColor: '#00B0FF',
    secondaryColor: '#00E5FF',
    accentColor: '#76FF03',
    bgGradient: ['#031626', '#072742', '#020C14'],
    decorIcon: `<circle cx="400" cy="180" r="70" fill="#062036" stroke="#00E5FF" stroke-width="4"/><path d="M370 145 L430 145 L420 220 L380 220 Z" fill="#00B0FF" opacity="0.8"/><line x1="390" y1="130" x2="425" y2="210" stroke="#76FF03" stroke-width="6" stroke-linecap="round"/>`,
    badgeText: 'CHILLED & CRAFTED',
  },
];

function escapeXml(unsafe) {
  return String(unsafe || '').replace(/[<>&'"]/g, (c) => {
    switch (c) {
      case '<': return '&lt;';
      case '>': return '&gt;';
      case '&': return '&amp;';
      case '\'': return '&apos;';
      case '"': return '&quot;';
    }
  });
}

function generateSvg({ name, subline, tagline, primaryColor, secondaryColor, accentColor, bgGradient, decorIcon, badgeText, width = 800, height = 600, isMobile = false }) {
  const scale = isMobile ? 0.75 : 1.0;
  const centerY = isMobile ? 320 : 380;
  const safeName = escapeXml(name);
  const safeSubline = escapeXml(subline);
  const safeTagline = escapeXml(tagline);
  const safeBadge = escapeXml(badgeText);

  return `
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${bgGradient[0]}" />
        <stop offset="50%" stop-color="${bgGradient[1]}" />
        <stop offset="100%" stop-color="${bgGradient[2]}" />
      </linearGradient>
      <radialGradient id="glow" cx="50%" cy="40%" r="60%">
        <stop offset="0%" stop-color="${primaryColor}" stop-opacity="0.35" />
        <stop offset="100%" stop-color="${bgGradient[2]}" stop-opacity="0" />
      </radialGradient>
      <linearGradient id="gold" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="${primaryColor}" />
        <stop offset="50%" stop-color="${secondaryColor}" />
        <stop offset="100%" stop-color="${accentColor}" />
      </linearGradient>
      <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="8" stdDeviation="12" flood-color="#000" flood-opacity="0.6"/>
      </filter>
    </defs>

    <!-- Background Base -->
    <rect width="${width}" height="${height}" fill="url(#bg)" />
    <!-- Ambient Radial Glow -->
    <rect width="${width}" height="${height}" fill="url(#glow)" />

    <!-- Grid / Architectural Motif Line Accent -->
    <g opacity="0.12" stroke="#FFF" stroke-width="1">
      <line x1="40" y1="0" x2="40" y2="${height}" />
      <line x1="${width - 40}" y1="0" x2="${width - 40}" y2="${height}" />
      <line x1="0" y1="40" x2="${width}" y2="40" />
      <line x1="0" y1="${height - 40}" x2="${width}" y2="${height - 40}" />
      <circle cx="${width / 2}" cy="${isMobile ? 180 : 200}" r="${isMobile ? 120 : 160}" fill="none" stroke="${secondaryColor}" stroke-dasharray="4 6"/>
    </g>

    <!-- Gourmet Brand Icon / Crest -->
    <g transform="translate(${width / 2 - 400}, ${isMobile ? -20 : 10})" filter="url(#shadow)">
      ${decorIcon}
    </g>

    <!-- Badge Tag -->
    <g transform="translate(${width / 2}, ${isMobile ? 245 : 290})">
      <rect x="-85" y="-14" width="170" height="28" rx="14" fill="${secondaryColor}" fill-opacity="0.2" stroke="${secondaryColor}" stroke-width="1.5" />
      <text x="0" y="5" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-weight="900" font-size="11" letter-spacing="2" fill="${accentColor}" text-anchor="middle">
        ${safeBadge}
      </text>
    </g>

    <!-- Restaurant Main Brand Name -->
    <text x="${width / 2}" y="${centerY}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-weight="900" font-size="${isMobile ? 32 : 40}" letter-spacing="1" fill="#FFFFFF" text-anchor="middle" filter="url(#shadow)">
      ${safeName}
    </text>

    <!-- Subline: Cuisine Identity -->
    <text x="${width / 2}" y="${centerY + (isMobile ? 32 : 38)}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-weight="700" font-size="${isMobile ? 14 : 16}" fill="${secondaryColor}" text-anchor="middle" letter-spacing="0.5">
      ${safeSubline}
    </text>

    <!-- Tagline: Specialty -->
    <text x="${width / 2}" y="${centerY + (isMobile ? 56 : 68)}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-weight="500" font-size="${isMobile ? 12 : 13.5}" fill="#B0BEC5" text-anchor="middle" opacity="0.9">
      ${safeTagline}
    </text>

    <!-- Elegant Bottom Border Bar -->
    <rect x="${width / 2 - 80}" y="${height - (isMobile ? 35 : 45)}" width="160" height="4" rx="2" fill="url(#gold)" />
  </svg>
  `;
}

async function run() {
  console.log('Generating restaurant kitchen/storefront images for all 9 cloud kitchens...');

  for (const rest of restaurants) {
    // 1. Desktop: 800 x 600
    const desktopSvg = Buffer.from(generateSvg({ ...rest, width: 800, height: 600, isMobile: false }));
    const desktopPngPath = path.join(outputDir, `${rest.id}-desktop.png`);
    const desktopWebpPath = path.join(outputDir, `${rest.id}-desktop.webp`);

    await sharp(desktopSvg).png({ quality: 95 }).toFile(desktopPngPath);
    await sharp(desktopSvg).webp({ quality: 90 }).toFile(desktopWebpPath);
    console.log(`Generated Desktop image: ${desktopPngPath}`);

    // 2. Mobile: 500 x 500
    const mobileSvg = Buffer.from(generateSvg({ ...rest, width: 500, height: 500, isMobile: true }));
    const mobilePngPath = path.join(outputDir, `${rest.id}-mobile.png`);
    const mobileWebpPath = path.join(outputDir, `${rest.id}-mobile.webp`);

    await sharp(mobileSvg).png({ quality: 95 }).toFile(mobilePngPath);
    await sharp(mobileSvg).webp({ quality: 90 }).toFile(mobileWebpPath);
    console.log(`Generated Mobile image: ${mobilePngPath}`);
  }

  console.log('All 9 restaurant brand images successfully created!');
}

run().catch(console.error);
