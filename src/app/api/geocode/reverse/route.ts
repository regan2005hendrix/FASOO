import { NextRequest, NextResponse } from "next/server";
import { unstable_cache } from "next/cache";
import { enforceRateLimit } from "@/lib/security";
import { MAX_GPS_ACCURACY_METERS, normalizeReverseGeocode, validCoordinates } from "@/lib/location/location-data";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store" };
class LookupError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}
// Cache public map data, without account information or the user's exact GPS fix.
const lookupAddress = unstable_cache(async (lat: string, lng: string, baseUrl: string) => {
  const limited = await enforceRateLimit("reverse-geocode-provider", "application", 1, 1);
  if (limited) throw new LookupError("Location lookup is busy. Please try again shortly or select your area manually.", limited.status);
  const url = new URL("reverse", baseUrl.replace(/\/$/, "") + "/");
  url.search = new URLSearchParams({ format: "geocodejson", lat, lon: lng, addressdetails: "1", "accept-language": "en" }).toString();
  const response = await fetch(url, {
    signal: AbortSignal.timeout(5000), cache: "no-store",
    headers: { "User-Agent": "FASOO/1.0 (+https://fasoofood.vercel.app)", "Accept-Language": "en" },
  });
  if (!response.ok) throw new LookupError("The map service is unavailable. Please select your area manually or try again later.", 503);
  const address = normalizeReverseGeocode(await response.json(), Number(lat), Number(lng));
  if (!address) throw new LookupError("The map service could not confirm your city. Please select your area and confirm your delivery address.", 422);
  return address;
}, ["reverse-geocode-address-v2"], { revalidate: 3600 });
export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const latValue = params.get("lat"), lngValue = params.get("lng");
  const latitude = Number(latValue), longitude = Number(lngValue);
  const accuracyValue = params.get("accuracy");
  const accuracy = accuracyValue === null ? null : Number(accuracyValue);
  if (!latValue?.trim() || !lngValue?.trim() || !validCoordinates(latitude, longitude) ||
      (accuracyValue !== null && (!accuracyValue.trim() || !Number.isFinite(accuracy) || accuracy! < 0))) {
    return NextResponse.json({ success: false, error: "Valid latitude, longitude and accuracy values are required." }, { status: 400, headers });
  }
  if (accuracy !== null && accuracy > MAX_GPS_ACCURACY_METERS) {
    return NextResponse.json({ success: false, error: "The GPS reading is too approximate. Enable precise location or select your area manually." }, { status: 422, headers });
  }
  try {
    const baseUrl = process.env.NOMINATIM_BASE_URL || "https://nominatim.openstreetmap.org";
    if (new URL(baseUrl).protocol !== "https:") throw new Error("Invalid geocoder configuration");
    const address = await lookupAddress(latitude.toFixed(5), longitude.toFixed(5), baseUrl);
    return NextResponse.json({ success: true, ...address, latitude, longitude, accuracyMeters: accuracy,
      source: "nominatim", attribution: "© OpenStreetMap contributors" }, { headers });
  } catch (error) {
    const known = error instanceof LookupError;
    const status = known ? error.status : 503;
    return NextResponse.json({ success: false, error: known ? error.message : "Location lookup is unavailable. Please try again or select your area manually." },
      { status, headers: { ...headers, ...(status === 429 ? { "Retry-After": "1" } : {}) } });
  }
}
