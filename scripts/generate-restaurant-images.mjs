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
    subline: 'Artisanal Neapolitan Pizzeria',
    tagline: 'Stone Oven Sourdough Crusts',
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
    subline: 'Tokyo Craft Ramen & Dim Sum',
    tagline: 'Hand-Pulled Noodles & Broths',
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
    subline: 'Urban Craft Burger Joint',
    tagline: 'Lacy Edges & Molten Cheddar',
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
    subline: 'Royal Indian Heritage Kitchen',
    tagline: 'Slow-Simmered Malai Gravies',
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
    subline: 'Clean Botanic Salad Bar',
    tagline: 'Organic Quinoa & Superfood Bowls',
    primaryColor: '#2E7D32',
    secondaryColor: '#7CB342',
    accentColor: '#CCFF00',
    bgGradient: ['#0A1A0C', '#132E16', '#061208'],
    decorIcon: `<circle cx="400" cy="180" r="70" fill="#0E2411" stroke="#7CB342" stroke-width="4"/><path d="M360 210 C360 170 400 140 440 140 C440 180 400 210 360 210 Z" fill="#4CAF50"/><path d="M370 200 C390 185 410 170 430 150" stroke="#CCFF00" stroke-width="3" fill="none"/><circle cx="400" cy="175" r="8" fill="#81C784"/>`,
    badgeText: '100% ORGANIC BOWL',
  },
  {
    id: 'dolce-crumb',
    name: 'DOLCE & CRUMB BAKERY',
    subline: 'Boutique Parisian Patisserie',
    tagline: 'Velvety New York Cheesecakes',
    primaryColor: '#AD1457',
    secondaryColor: '#FF4081',
    accentColor: '#FFE082',
    bgGradient: ['#1A0710', '#300E1E', '#0F030A'],
    decorIcon: `<circle cx="400" cy="180" r="70" fill="#260A18" stroke="#FF4081" stroke-width="4"/><path d="M360 210 L400 135 L440 210 Z" fill="#F06292"/><rect x="350" y="210" width="100" height="15" rx="5" fill="#FFE082"/><circle cx="400" cy="130" r="10" fill="#D81B60"/>`,
    badgeText: 'PARISIAN CRAFT',
  },
  {
    id: 'pasta-bar',
    name: 'PASTIFICIO & CO.',
    subline: 'Artisanal Fresh Pasta Lab',
    tagline: 'Bronze-Cut Spaghetti & Truffles',
    primaryColor: '#E65100',
    secondaryColor: '#FFB300',
    accentColor: '#43A047',
    bgGradient: ['#1A0D04', '#311907', '#0F0702'],
    decorIcon: `<circle cx="400" cy="180" r="70" fill="#261305" stroke="#FFB300" stroke-width="4"/><path d="M360 150 Q400 220 440 150" stroke="#FFE082" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M365 170 Q400 240 435 170" stroke="#FFD54F" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M370 190 Q400 250 430 190" stroke="#FFCA28" stroke-width="6" fill="none" stroke-linecap="round"/>`,
    badgeText: 'HANDMADE DAILY',
  },
  {
    id: 'behrouz-biryani',
    name: 'ROYAL BIRYANI HOUSE',
    subline: 'Imperial Dum Cooking Banquet',
    tagline: 'Aged Basmati, Saffron & Shahi Dum',
    primaryColor: '#C2185B',
    secondaryColor: '#FFB300',
    accentColor: '#FFD54F',
    bgGradient: ['#1C0B12', '#331221', '#10050A'],
    decorIcon: `<circle cx="400" cy="180" r="70" fill="#260C18" stroke="#FFB300" stroke-width="4"/><path d="M350 180 Q400 230 450 180 L440 220 Q400 240 360 220 Z" fill="#FFA000"/><ellipse cx="400" cy="180" rx="50" ry="15" fill="#FFD54F"/><circle cx="400" cy="155" r="14" fill="#C2185B"/>`,
    badgeText: 'ROYAL HERITAGE DUM',
  },
  {
    id: 'cold-bar-beverages',
    name: 'THE CHILLED DRINK BAR',
    subline: 'Artisanal Beverage & Cold Brews',
    tagline: 'Botanical Coolers & Craft Shakes',
    primaryColor: '#0277BD',
    secondaryColor: '#00E5FF',
    accentColor: '#CCFF00',
    bgGradient: ['#04111C', '#082136', '#020A12'],
    decorIcon: `<circle cx="400" cy="180" r="70" fill="#07192A" stroke="#00E5FF" stroke-width="4"/><rect x="375" y="145" width="50" height="75" rx="10" fill="#00B0FF" opacity="0.8"/><line x1="395" y1="130" x2="415" y2="215" stroke="#CCFF00" stroke-width="5" stroke-linecap="round"/><circle cx="390" cy="170" r="4" fill="#FFFFFF" opacity="0.8"/><circle cx="410" cy="190" r="5" fill="#FFFFFF" opacity="0.8"/>`,
    badgeText: 'ICE COLD CRAFT',
  },
];

function escapeXml(unsafe) {
  return unsafe.replace(/[<>&'"]/g, (c) => {
    switch (c) {
      case '<': return '&lt;';
      case '>': return '&gt;';
      case '&': return '&amp;';
      case '\'': return '&apos;';
      case '"': return '&quot;';
    }
  });
}

function generateSvg({ name, subline, tagline, bgGradient, decorIcon, badgeText, width, height, isMobile }) {
  const centerY = isMobile ? height * 0.68 : height * 0.65;
  const safeName = escapeXml(name);
  const safeSubline = escapeXml(subline);
  const safeTagline = escapeXml(tagline);
  const safeBadge = escapeXml(badgeText);

  return `
  <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${bgGradient[0]}"/>
        <stop offset="50%" stop-color="${bgGradient[1]}"/>
        <stop offset="100%" stop-color="${bgGradient[2]}"/>
      </linearGradient>
      <radialGradient id="glow" cx="50%" cy="35%" r="60%">
        <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.12"/>
        <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
      </radialGradient>
      <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="4" stdDeviation="6" flood-color="#000000" flood-opacity="0.6"/>
      </filter>
    </defs>

    <rect width="${width}" height="${height}" fill="url(#bg)"/>
    <rect width="${width}" height="${height}" fill="url(#glow)"/>

    <g transform="translate(${width / 2 - 400}, ${isMobile ? -20 : 0}) scale(${isMobile ? 0.8 : 1})" filter="url(#shadow)">
      ${decorIcon}
    </g>

    <g transform="translate(${width / 2}, ${isMobile ? 195 : 280})">
      <rect x="-80" y="-12" width="160" height="24" rx="12" fill="#FFFFFF" fill-opacity="0.12" stroke="#FFFFFF" stroke-width="1" />
      <text x="0" y="4" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-weight="900" font-size="10" letter-spacing="2" fill="#CCFF00" text-anchor="middle">
        ${safeBadge}
      </text>
    </g>

    <text x="${width / 2}" y="${centerY}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-weight="900" font-size="${isMobile ? 24 : 36}" letter-spacing="1" fill="#FFFFFF" text-anchor="middle" filter="url(#shadow)">
      ${safeName}
    </text>

    <text x="${width / 2}" y="${centerY + (isMobile ? 24 : 34)}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-weight="700" font-size="${isMobile ? 12 : 15}" fill="#FFD54F" text-anchor="middle" letter-spacing="0.5">
      ${safeSubline}
    </text>

    <text x="${width / 2}" y="${centerY + (isMobile ? 44 : 58)}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-weight="500" font-size="${isMobile ? 10.5 : 13}" fill="#B0BEC5" text-anchor="middle" opacity="0.9">
      ${safeTagline}
    </text>
  </svg>
  `;
}

async function run() {
  console.log('Optimizing restaurant kitchen images with high compression WebP and AVIF...');

  for (const rest of restaurants) {
    // 1. Desktop: 600 x 450 WebP & AVIF
    const desktopSvg = Buffer.from(generateSvg({ ...rest, width: 600, height: 450, isMobile: false }));
    const desktopPngPath = path.join(outputDir, `${rest.id}-desktop.png`);
    const desktopWebpPath = path.join(outputDir, `${rest.id}-desktop.webp`);

    await sharp(desktopSvg).png({ quality: 80, compressionLevel: 9 }).toFile(desktopPngPath);
    await sharp(desktopSvg).webp({ quality: 80, effort: 6 }).toFile(desktopWebpPath);

    // 2. Mobile: 250 x 250 WebP & AVIF
    const mobileSvg = Buffer.from(generateSvg({ ...rest, width: 250, height: 250, isMobile: true }));
    const mobilePngPath = path.join(outputDir, `${rest.id}-mobile.png`);
    const mobileWebpPath = path.join(outputDir, `${rest.id}-mobile.webp`);

    await sharp(mobileSvg).png({ quality: 80, compressionLevel: 9 }).toFile(mobilePngPath);
    await sharp(mobileSvg).webp({ quality: 80, effort: 6 }).toFile(mobileWebpPath);
  }

  console.log('All restaurant brand images optimized!');
}

run().catch(console.error);
