import { MAX_GPS_ACCURACY_METERS, MAX_GPS_AGE_MS, validCoordinates, type DeliveryLocation } from "./location-data";
type GeolocationSource = Pick<Geolocation, "watchPosition" | "clearWatch">;
type PositionFix = { latitude: number; longitude: number; accuracy: number; timestamp: number };
const preciseLocationMessage = "A precise location is unavailable. Enable precise location, try again outdoors, or select your area manually.";
export function getPrecisePosition(
  geolocation: GeolocationSource | undefined = typeof navigator === "undefined" ? undefined : navigator.geolocation,
  signal?: AbortSignal, timeoutMs = 15_000,
): Promise<PositionFix> {
  return new Promise((resolve, reject) => {
    if (!geolocation) { reject(new Error("Location is not supported by this browser. Please select your area manually.")); return; }
    let watchId: number | undefined;
    let finished = false;
    const cleanup = () => { clearTimeout(timer); if (watchId !== undefined) geolocation.clearWatch(watchId); signal?.removeEventListener("abort", abort); };
    const fail = (error: Error) => { if (!finished) { finished = true; cleanup(); reject(error); } };
    const abort = () => fail(new DOMException("Location detection cancelled", "AbortError"));
    const timer = setTimeout(() => fail(new Error(preciseLocationMessage)), timeoutMs);
    if (signal?.aborted) { abort(); return; }
    signal?.addEventListener("abort", abort, { once: true });
    try {
      watchId = geolocation.watchPosition((position) => {
        if (finished) return;
        const { latitude, longitude, accuracy } = position.coords;
        if (!validCoordinates(latitude, longitude) || !Number.isFinite(accuracy) || accuracy < 0 || accuracy > MAX_GPS_ACCURACY_METERS ||
            !Number.isFinite(position.timestamp) || Math.abs(Date.now() - position.timestamp) > MAX_GPS_AGE_MS) return;
        finished = true; cleanup(); resolve({ latitude, longitude, accuracy, timestamp: position.timestamp });
      }, (error) => fail(new Error(error.code === 1 ? "Location permission was denied. Enable precise location permission or select your area manually." : preciseLocationMessage)),
      { enableHighAccuracy: true, maximumAge: 0, timeout: timeoutMs });
      if (finished) geolocation.clearWatch(watchId);
    } catch { fail(new Error(preciseLocationMessage)); }
  });
}
export async function detectDeliveryLocation(options: { signal?: AbortSignal; geolocation?: GeolocationSource; fetcher?: typeof fetch } = {}): Promise<DeliveryLocation> {
  const position = await getPrecisePosition(options.geolocation, options.signal);
  const controller = new AbortController();
  const abort = () => controller.abort();
  const timer = setTimeout(abort, 10_000);
  if (options.signal?.aborted) controller.abort();
  options.signal?.addEventListener("abort", abort, { once: true });
  try {
    if (options.signal?.aborted) throw new DOMException("Location detection cancelled", "AbortError");
    const query = new URLSearchParams({ lat: String(position.latitude), lng: String(position.longitude), accuracy: String(position.accuracy) });
    const response = await (options.fetcher || fetch)(`/api/geocode/reverse?${query}`, { signal: controller.signal, cache: "no-store" });
    const data = await response.json();
    if (!response.ok || !data.success) throw new Error(typeof data.error === "string" ? data.error : "Could not confirm your location. Please select it manually.");
    if (typeof data.city !== "string" || !data.city.trim() || typeof data.area !== "string" || typeof data.pincode !== "string" || typeof data.label !== "string" ||
        data.latitude !== position.latitude || data.longitude !== position.longitude) throw new Error("The detected address could not be verified. Please select your area manually.");
    return { ...data, accuracyMeters: position.accuracy };
  } catch (error) {
    if (options.signal?.aborted) throw new DOMException("Location detection cancelled", "AbortError");
    if (controller.signal.aborted) throw new Error("Location lookup took too long. Try again or select your area manually.");
    if (error instanceof TypeError || error instanceof SyntaxError) throw new Error("Could not reach the map service. Please try again or select your area manually.");
    throw error;
  } finally { clearTimeout(timer); options.signal?.removeEventListener("abort", abort); }
}
