export const MAX_GPS_ACCURACY_METERS = 250;
export const MAX_GPS_AGE_MS = 15_000;
export interface DeliveryLocation {
  area: string; city: string; state: string; pincode: string; label: string;
  formatted: string; latitude: number; longitude: number;
  accuracyMeters: number | null; requiresAddressConfirmation: boolean;
}
const text = (value: unknown): string => typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
export function validCoordinates(latitude: number, longitude: number): boolean {
  return Number.isFinite(latitude) && Number.isFinite(longitude) && latitude >= -90 && latitude <= 90 && longitude >= -180 && longitude <= 180;
}
export function canonicalCity(value: unknown): string {
  const name = text(value).replace(/[\u2010-\u2015]/g, "-");
  return /^mira[\s-]*(?:bhayand[ae]r|bhaindar)(?: municipal (?:corporation|council))?$/i.test(name) ? "Mira-Bhayandar" : name;
}
function distanceMeters(lat: number, lng: number, otherLat: number, otherLng: number): number {
  const radians = Math.PI / 180;
  const a = Math.sin((otherLat - lat) * radians / 2) ** 2 + Math.cos(lat * radians) * Math.cos(otherLat * radians) * Math.sin((otherLng - lng) * radians / 2) ** 2;
  return 6_371_000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
}
/** Keep the provider's structured city separate from its neighbourhood. */
export function normalizeReverseGeocode(value: unknown, latitude: number, longitude: number): Omit<DeliveryLocation, "latitude" | "longitude" | "accuracyMeters"> | null {
  if (!value || typeof value !== "object") return null;
  const collection = value as { features?: Array<{ properties?: { geocoding?: Record<string, unknown> }; geometry?: { type?: string; coordinates?: number[] } }> };
  const feature = collection.features?.[0];
  const address = feature?.properties?.geocoding;
  if (!address) return null;
  const admin = address.admin && typeof address.admin === "object" ? address.admin as Record<string, unknown> : {};
  const municipality = canonicalCity(admin.level8);
  const city = municipality === "Mira-Bhayandar" ? municipality : canonicalCity(address.city);
  if (!city) return null; // County/district is not a substitute for city.
  const point = feature?.geometry?.coordinates;
  if (feature?.geometry?.type === "Point" && point?.length === 2) {
    if (!validCoordinates(point[1], point[0])) return null;
    if (distanceMeters(latitude, longitude, point[1], point[0]) > 1000 && !["city", "county", "state", "country"].includes(text(address.type))) return null;
  }
  const area = text(address.locality) || text(address.district) || city;
  const rawPostcode = text(address.postcode);
  const pincode = text(address.country_code).toLowerCase() === "in" ? /^\d{6}$/.test(rawPostcode) ? rawPostcode : "" : rawPostcode;
  const label = area.toLowerCase() === city.toLowerCase() ? city : `${city} · ${area}`;
  return { area, city, state: text(address.state), pincode, label,
    formatted: [area, city, text(address.state), pincode, text(address.country)].filter(Boolean).join(", "), requiresAddressConfirmation: true };
}
