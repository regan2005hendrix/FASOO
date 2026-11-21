"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";

const DynamicAuthModal = dynamic(
  () => import("./AuthModal").then((mod) => mod.AuthModal),
  { ssr: false }
);

const DynamicPresenceTracker = dynamic(
  () => import("../PresenceTracker").then((mod) => mod.PresenceTracker),
  { ssr: false }
);

export function AuthModal() {
  const { isAuthModalOpen } = useAuth();
  const [enablePresence, setEnablePresence] = useState(false);

  useEffect(() => {
    // Presence is telemetry: start it at browser idle after the page has loaded,
    // rather than interrupting the initial render with a fixed timer.
    let idleId: number | undefined;
    let timer: number | undefined;
    const schedulePresence = () => {
      if (typeof window.requestIdleCallback === "function") {
        idleId = window.requestIdleCallback(() => setEnablePresence(true), { timeout: 3000 });
      } else {
        timer = window.setTimeout(() => setEnablePresence(true), 0);
      }
    };
    if (document.readyState === "complete") schedulePresence();
    else window.addEventListener("load", schedulePresence, { once: true });
    return () => {
      window.removeEventListener("load", schedulePresence);
      if (idleId !== undefined) window.cancelIdleCallback(idleId);
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, []);

  return (
    <>
      {isAuthModalOpen ? <DynamicAuthModal /> : null}
      {enablePresence ? <DynamicPresenceTracker /> : null}
    </>
  );
}
