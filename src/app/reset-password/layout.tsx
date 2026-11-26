import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Reset Password",
  description: "Verify your recovery link and set a new password for your FASOO account.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function ResetPasswordLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
