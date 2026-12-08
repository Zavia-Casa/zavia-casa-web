"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Lock } from "lucide-react";
import { adminSignInAction } from "@/actions/auth";
import { ForgotPasswordForm } from "@/components/storefront/AuthForms";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { sanitizeInternalRedirectPath } from "@/lib/utils";

export function AdminLoginForm({ redirectTo }: { redirectTo?: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [mode, setMode] = useState<"login" | "forgot">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    startTransition(async () => {
      const result = await adminSignInAction({ email, password });
      if (!result.success) {
        setError(result.error.message);
        return;
      }

      const candidate = sanitizeInternalRedirectPath(
        redirectTo,
        result.data.redirectTo
      );
      const target =
        candidate.startsWith("/admin") && candidate !== "/admin/login"
          ? candidate
          : "/admin";

      router.push(target);
      router.refresh();
    });
  }

  if (mode === "forgot") {
    return (
      <div>
        <ForgotPasswordForm
          scope="admin"
          initialEmail={email}
          onSuccess={(msg) => {
            setNotice(msg);
            setTimeout(() => setMode("login"), 1200);
          }}
        />
        <div className="mt-5 text-center">
          <button
            type="button"
            onClick={() => setMode("login")}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-chocolate transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Admin Sign In</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-4">
      {notice && (
        <p className="rounded-[6px] bg-white p-3 text-xs text-chocolate ring-1 ring-taupe/35">
          {notice}
        </p>
      )}

      <div>
        <label
          htmlFor="admin-login-email"
          className="block text-xs font-medium text-foreground mb-1.5"
        >
          Admin Email
        </label>
        <input
          id="admin-login-email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          placeholder="Enter email"
          className="w-full rounded-[6px] bg-white px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted ring-1 ring-taupe/35 focus:ring-2 focus:ring-chocolate/40 focus:outline-none"
        />
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label
            htmlFor="admin-login-password"
            className="block text-xs font-medium text-foreground"
          >
            Password
          </label>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setNotice(null);
              setMode("forgot");
            }}
            className="text-[11px] text-muted hover:text-chocolate underline underline-offset-4 cursor-pointer"
          >
            Forgot password?
          </button>
        </div>
        <PasswordInput
          id="admin-login-password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          placeholder="Enter password"
          className="w-full rounded-[6px] bg-white px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted ring-1 ring-taupe/35 focus:ring-2 focus:ring-chocolate/40 focus:outline-none"
        />
      </div>

      {error && (
        <p className="text-xs text-[#8A2C2C]" role="alert">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="w-full inline-flex items-center justify-center gap-2 rounded-[6px] bg-espresso py-2.5 text-sm font-medium text-cream-light hover:bg-chocolate transition-colors disabled:opacity-60"
      >
        <Lock className="h-3.5 w-3.5" />
        <span>{isPending ? "Signing In..." : "Sign In to Admin"}</span>
      </button>
    </form>
  );
}

