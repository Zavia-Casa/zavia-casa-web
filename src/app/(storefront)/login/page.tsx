import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LoginForm } from "@/components/storefront/AuthForms";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to your Zavia Casa account to view orders and saved pieces.",
  robots: { index: false, follow: false },
};

async function LoginFormWrapper({
  searchParams,
}: {
  searchParams: Promise<{ redirectTo?: string }>;
}) {
  const { redirectTo } = await searchParams;
  return <LoginForm redirectTo={redirectTo} />;
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ redirectTo?: string }>;
}) {
  return (
    <div className="mx-auto max-w-md px-4 sm:px-6 py-12 sm:py-16">
      <div className="rounded-[8px] border border-border bg-cream-light p-6 sm:p-8">
        <p className="text-[11px] uppercase tracking-[0.2em] text-muted text-center">
          Account
        </p>
        <h1 className="mt-2 font-serif text-3xl font-normal text-foreground text-center">
          Sign In
        </h1>
        <p className="mt-2 text-xs text-muted text-center">
          Welcome back to Zavia Casa.
        </p>

        <Suspense fallback={<div className="py-8 text-center text-xs text-muted">Loading...</div>}>
          <LoginFormWrapper searchParams={searchParams} />
        </Suspense>

        <p className="mt-5 text-center text-xs text-muted">
          New to Zavia Casa?{" "}
          <Link
            href="/register"
            className="font-medium text-foreground underline underline-offset-4 hover:text-chocolate"
          >
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
