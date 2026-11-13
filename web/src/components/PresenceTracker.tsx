"use client";

import { useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/context/AuthContext";

function readSelectedLocation(): { locationName: string; city: string } {
  try {
    const raw = localStorage.getItem("fasoo_location");
    if (!raw) return { locationName: "Bandra West, Mumbai", city: "Mumbai" };
    const parsed = JSON.parse(raw) as { name?: string; shortName?: string; city?: string };
    const locationName = parsed.name || parsed.shortName || "Bandra West, Mumbai";
    const city = parsed.city || (locationName.includes(",") ? locationName.split(",").pop()?.trim() : "") || "Mumbai";
    return { locationName, city };
  } catch {
    return { locationName: "Bandra West, Mumbai", city: "Mumbai" };
  }
}

function getOrCreatePresenceId(): string {
  try {
    const existing = sessionStorage.getItem("fasoo_presence_id");
    if (existing) return existing;
    const created = `vis_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    sessionStorage.setItem("fasoo_presence_id", created);
    return created;
  } catch {
    return `vis_${Date.now()}`;
  }
}

/**
 * Tracks real-time visitor presence on Supabase Realtime and syncs logged-in delivery area.
 */
export function PresenceTracker() {
  const { user, profile } = useAuth();
  const channelRef = useRef<ReturnType<ReturnType<typeof createClient>["channel"]> | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.location.pathname.startsWith("/admin")) return;

    const supabase = createClient();
    const sessionId = getOrCreatePresenceId();
    const channel = supabase.channel("fasoo-live-presence", {
      config: { presence: { key: sessionId } },
    });
    channelRef.current = channel;

    const buildPayload = () => {
      const { locationName, city } = readSelectedLocation();
      const displayName =
        profile?.full_name ||
        (typeof user?.user_metadata?.full_name === "string" ? user.user_metadata.full_name : "") ||
        (user ? "Signed-In Foodie" : "Guest Visitor");
      return {
        sessionId,
        isAuthenticated: Boolean(user),
        userId: user?.id || null,
        name: displayName,
        email: user?.email || null,
        city,
        location: locationName,
        page: window.location.pathname,
        onlineAt: new Date().toISOString(),
      };
    };

    const syncUserLocationMetadata = async () => {
      if (!user) return;
      const { locationName, city } = readSelectedLocation();
      const cacheKey = `fasoo_loc_synced_${user.id}`;
      try {
        if (sessionStorage.getItem(cacheKey) === locationName) return;
        const { error } = await supabase.auth.updateUser({
          data: { selected_location: locationName, selected_city: city },
        });
        if (!error) {
          sessionStorage.setItem(cacheKey, locationName);
        }
      } catch {
        // Ignore silent telemetry sync failures
      }
    };

    channel.subscribe((status) => {
      if (status === "SUBSCRIBED") {
        void channel.track(buildPayload());
        void syncUserLocationMetadata();
      }
    });

    const handleLocationChange = () => {
      if (channelRef.current) {
        void channelRef.current.track(buildPayload());
      }
      void syncUserLocationMetadata();
    };

    window.addEventListener("fasoo_location_updated", handleLocationChange);
    window.addEventListener("storage", handleLocationChange);

    return () => {
      window.removeEventListener("fasoo_location_updated", handleLocationChange);
      window.removeEventListener("storage", handleLocationChange);
      channelRef.current = null;
      void supabase.removeChannel(channel);
    };
  }, [user, profile]);

  return null;
}
