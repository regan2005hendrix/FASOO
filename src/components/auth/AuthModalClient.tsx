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
    const delayMs = typeof window !== "undefined" && window.innerWidth < 768 ? 4500 : 1200;
    const timer = setTimeout(() => setEnablePresence(true), delayMs);
    return () => clearTimeout(timer);
  }, []);

  return (
    <>
      {isAuthModalOpen ? <DynamicAuthModal /> : null}
      {enablePresence ? <DynamicPresenceTracker /> : null}
    </>
  );
}
