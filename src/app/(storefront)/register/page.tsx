import type { Metadata } from "next";
import Link from "next/link";
import { RegisterForm } from "@/components/storefront/AuthForms";

export const metadata: Metadata = {
  title: "Create Account",
  description: "Create a Zavia Casa account for faster checkout and order history.",
  robots: { index: false, follow: false },
};

export default function RegisterPage() {
  return (
    <div className="mx-auto max-w-md px-4 sm:px-6 py-12 sm:py-16">
      <div className="rounded-[8px] border border-border bg-cream-light p-6 sm:p-8">
        <p className="text-[11px] uppercase tracking-[0.2em] text-muted text-center">
          Join Zavia Casa
        </p>
        <h1 className="mt-2 font-serif text-3xl font-normal text-foreground text-center">
          Create Account
        </h1>
        <p className="mt-2 text-xs text-muted text-center">
          Enjoy seamless checkout and order tracking.
        </p>

        <RegisterForm />

        <p className="mt-5 text-center text-xs text-muted">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-medium text-foreground underline underline-offset-4 hover:text-chocolate"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
