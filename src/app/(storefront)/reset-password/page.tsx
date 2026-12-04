import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/storefront/AuthForms";

export const metadata: Metadata = {
  title: "Set New Password",
  description: "Choose a new password for your Zavia Casa account.",
};

export default function ResetPasswordPage() {
  return (
    <div className="mx-auto max-w-md px-4 sm:px-6 py-12 sm:py-16">
      <div className="rounded-[8px] border border-border bg-cream-light p-6 sm:p-8">
        <p className="text-[11px] uppercase tracking-[0.2em] text-muted text-center">
          Security
        </p>
        <h1 className="mt-2 font-serif text-3xl font-normal text-foreground text-center">
          Set New Password
        </h1>
        <p className="mt-2 text-xs text-muted text-center">
          Choose a strong password of at least 8 characters.
        </p>

        <ResetPasswordForm />
      </div>
    </div>
  );
}
