import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthRouteModal } from "@/components/storefront/AuthRouteModal";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to your Zavia Casa account to view orders and saved pieces.",
  robots: { index: false, follow: false },
};

async function LoginModalWrapper({
  searchParams,
}: {
  searchParams: Promise<{ redirectTo?: string }>;
}) {
  const { redirectTo } = await searchParams;
  return <AuthRouteModal initialMode="login" redirectTo={redirectTo} />;
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ redirectTo?: string }>;
}) {
  return (
    <div className="min-h-[60vh]">
      <Suspense fallback={null}>
        <LoginModalWrapper searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
