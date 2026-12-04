import type { Metadata } from "next";
import { AuthRouteModal } from "@/components/storefront/AuthRouteModal";

export const metadata: Metadata = {
  title: "Create Account",
  description: "Create a Zavia Casa account for faster checkout and order history.",
  robots: { index: false, follow: false },
};

export default function RegisterPage() {
  return (
    <div className="min-h-[60vh]">
      <AuthRouteModal initialMode="register" />
    </div>
  );
}
