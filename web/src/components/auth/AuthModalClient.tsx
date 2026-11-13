"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

const DynamicAuthModal = dynamic(
  () => import("./AuthModal").then((mod) => mod.AuthModal),
  { ssr: false }
);

const DynamicPresenceTracker = dynamic(
  () => import("../PresenceTracker").then((mod) => mod.PresenceTracker),
  { ssr: false }
);

export function AuthModal() {
  const [enablePresence, setEnablePresence] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setEnablePresence(true), 1200);
    return () => clearTimeout(timer);
  }, []);

  return (
    <>
      <DynamicAuthModal />
      {enablePresence ? <DynamicPresenceTracker /> : null}
    </>
  );
}
