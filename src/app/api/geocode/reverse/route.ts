import { NextRequest, NextResponse } from "next/server";

// Fallback lookup table for common Indian coordinates
const KNOWN_AREAS: Array<{
  lat: number;
  lng: number;
  radiusKm: number;
  area: string;
  city: string;
  pincode: string;
}> = [
  // Mumbai Western Suburbs
  { lat: 19.28, lng: 72.78, radiusKm: 8, area: "Uttan, Bhayandar West", city: "Mumbai", pincode: "401106" },
  { lat: 19.29, lng: 72.85, radiusKm: 6, area: "Bhayandar East", city: "Mumbai", pincode: "401105" },
  { lat: 19.28, lng: 72.86, radiusKm: 6, area: "Mira Road", city: "Mumbai", pincode: "401107" },
  { lat: 19.23, lng: 72.85, radiusKm: 6, area: "Borivali West", city: "Mumbai", pincode: "400092" },
  { lat: 19.20, lng: 72.84, radiusKm: 5, area: "Kandivali West", city: "Mumbai", pincode: "400067" },
  { lat: 19.17, lng: 72.84, radiusKm: 5, area: "Malad West", city: "Mumbai", pincode: "400064" },
  { lat: 19.13, lng: 72.82, radiusKm: 5, area: "Andheri West", city: "Mumbai", pincode: "400053" },
  { lat: 19.11, lng: 72.83, radiusKm: 4, area: "Juhu", city: "Mumbai", pincode: "400049" },
  { lat: 19.06, lng: 72.83, radiusKm: 4, area: "Bandra West", city: "Mumbai", pincode: "400050" },
  { lat: 19.01, lng: 72.84, radiusKm: 4, area: "Dadar West", city: "Mumbai", pincode: "400028" },
  { lat: 18.93, lng: 72.82, radiusKm: 6, area: "Colaba / Nariman Point", city: "Mumbai", pincode: "400001" },
  { lat: 19.07, lng: 72.87, radiusKm: 6, area: "BKC / Kurla", city: "Mumbai", pincode: "400051" },
  { lat: 19.17, lng: 72.95, radiusKm: 8, area: "Thane West", city: "Thane", pincode: "400601" },
  { lat: 19.03, lng: 73.02, radiusKm: 8, area: "Vashi, Navi Mumbai", city: "Navi Mumbai", pincode: "400703" },

  // Bengaluru
  { lat: 12.97, lng: 77.64, radiusKm: 6, area: "Indiranagar", city: "Bengaluru", pincode: "560038" },
  { lat: 12.93, lng: 77.62, radiusKm: 6, area: "Koramangala", city: "Bengaluru", pincode: "560034" },
  { lat: 12.91, lng: 77.58, radiusKm: 6, area: "Jayanagar", city: "Bengaluru", pincode: "560041" },
  { lat: 12.97, lng: 77.59, radiusKm: 8, area: "MG Road / Central", city: "Bengaluru", pincode: "560001" },

  // Delhi NCR
  { lat: 28.63, lng: 77.22, radiusKm: 8, area: "Connaught Place", city: "New Delhi", pincode: "110001" },
  { lat: 28.46, lng: 77.03, radiusKm: 10, area: "Cyber City, DLF Phase 2", city: "Gurugram", pincode: "122002" },

  // Pune
  { lat: 18.53, lng: 73.89, radiusKm: 6, area: "Koregaon Park", city: "Pune", pincode: "411001" },
  { lat: 18.51, lng: 73.81, radiusKm: 6, area: "Kothrud", city: "Pune", pincode: "411038" },

  // Hyderabad
  { lat: 17.43, lng: 78.40, radiusKm: 8, area: "Jubilee Hills", city: "Hyderabad", pincode: "500033" },
];

function haversineDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const latStr = searchParams.get("lat");
    const lngStr = searchParams.get("lng");

    if (!latStr || !lngStr) {
      return NextResponse.json(
        { success: false, error: "Latitude and longitude query parameters are required" },
        { status: 400 }
      );
    }

    const lat = parseFloat(latStr);
    const lng = parseFloat(lngStr);

    if (isNaN(lat) || isNaN(lng)) {
      return NextResponse.json(
        { success: false, error: "Invalid numeric coordinates provided" },
        { status: 400 }
      );
    }

    let detectedArea = "";
    let detectedCity = "";
    let detectedPincode = "";
    let detectedState = "Maharashtra";
    let formattedAddress = "";

    // 1. Try Nominatim with appropriate server-side User-Agent header
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3500);

      const nomRes = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&addressdetails=1`,
        {
          signal: controller.signal,
          headers: {
            "User-Agent": "FASOOGourmetKitchens/1.0 (contact@fasoofood.com)",
            "Accept-Language": "en",
          },
        }
      );
      clearTimeout(timeoutId);

      if (nomRes.ok) {
        const data = await nomRes.json();
        const addr = data.address || {};

        detectedArea =
          addr.suburb ||
          addr.neighbourhood ||
          addr.residential ||
          addr.road ||
          addr.village ||
          addr.hamlet ||
          addr.city_district ||
          "";

        detectedCity =
          addr.city ||
          addr.town ||
          addr.municipality ||
          addr.county ||
          addr.state_district ||
          "";

        detectedPincode = addr.postcode || "";
        detectedState = addr.state || "Maharashtra";
        formattedAddress = data.display_name || "";
      }
    } catch (nomErr) {
      console.warn("Server-side Nominatim lookup failed or timed out:", nomErr);
    }

    // 2. Try BigDataCloud reverse geocode if pincode or city is still missing
    if (!detectedPincode || !detectedCity) {
      try {
        const bdcController = new AbortController();
        const bdcTimeout = setTimeout(() => bdcController.abort(), 2500);

        const bdcRes = await fetch(
          `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`,
          { signal: bdcController.signal }
        );
        clearTimeout(bdcTimeout);

        if (bdcRes.ok) {
          const bdcData = await bdcRes.json();
          if (!detectedArea) {
            detectedArea = bdcData.locality || bdcData.city || "";
          }
          if (!detectedCity) {
            detectedCity = bdcData.city || bdcData.principalSubdivision || "";
          }
          if (!detectedPincode && bdcData.postcode) {
            detectedPincode = bdcData.postcode;
          }
          if (bdcData.principalSubdivision) {
            detectedState = bdcData.principalSubdivision;
          }
        }
      } catch (bdcErr) {
        console.warn("BigDataCloud fallback lookup warning:", bdcErr);
      }
    }

    // 3. Fallback to Known Indian Areas table if pincode or city is still missing
    let closestKnown = KNOWN_AREAS[0];
    let minDistance = Infinity;

    for (const known of KNOWN_AREAS) {
      const d = haversineDistanceKm(lat, lng, known.lat, known.lng);
      if (d < minDistance) {
        minDistance = d;
        closestKnown = known;
      }
    }

    if (!detectedPincode && minDistance <= 35) {
      detectedPincode = closestKnown.pincode;
    }
    if (!detectedCity && minDistance <= 35) {
      detectedCity = closestKnown.city;
    }
    if (!detectedArea && minDistance <= 35) {
      detectedArea = closestKnown.area;
    }

    // Default sensible fallbacks if in Mumbai/Maharashtra region
    if (!detectedPincode) detectedPincode = "400050";
    if (!detectedCity) detectedCity = "Mumbai";
    if (!detectedArea) detectedArea = "Current Delivery Location";

    if (!formattedAddress) {
      formattedAddress = `${detectedArea}, ${detectedCity}, ${detectedState} ${detectedPincode}`;
    }

    return NextResponse.json({
      success: true,
      area: detectedArea,
      city: detectedCity,
      state: detectedState,
      pincode: detectedPincode,
      latitude: lat,
      longitude: lng,
      formatted: formattedAddress,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Reverse geocoding error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
