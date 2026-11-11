"use client";

import dynamic from "next/dynamic";

const DynamicAuthModal = dynamic(
  () => import("./AuthModal").then((mod) => mod.AuthModal),
  { ssr: false }
);

export function AuthModal() {
  return <DynamicAuthModal />;
}
