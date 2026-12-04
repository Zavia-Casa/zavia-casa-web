import type { Metadata } from "next";
import Link from "next/link";
import { ForgotPasswordForm } from "@/components/storefront/AuthForms";

export const metadata: Metadata = {
  title: "Forgot Password",
  description: "Request a password recovery link for your Zavia Casa account.",
};

export default function ForgotPasswordPage() {
  return (
    <div className="mx-auto max-w-md px-4 sm:px-6 py-12 sm:py-16">
      <div className="rounded-[8px] border border-border bg-cream-light p-6 sm:p-8">
        <p className="text-[11px] uppercase tracking-[0.2em] text-muted text-center">
          Account Recovery
        </p>
        <h1 className="mt-2 font-serif text-3xl font-normal text-foreground text-center">
          Reset Password
        </h1>
        <p className="mt-2 text-xs text-muted text-center">
          Enter your email address and we will send a recovery link.
        </p>

        <ForgotPasswordForm />

        <p className="mt-5 text-center text-xs text-muted">
          Remembered your password?{" "}
          <Link
            href="/login"
            className="font-medium text-foreground underline underline-offset-4 hover:text-chocolate"
          >
            Back to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
