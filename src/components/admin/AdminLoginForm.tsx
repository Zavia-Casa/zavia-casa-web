"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import { adminSignInAction } from "@/actions/auth";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { sanitizeInternalRedirectPath } from "@/lib/utils";

export function AdminLoginForm({ redirectTo }: { redirectTo?: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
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

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-4">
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
          placeholder="admin@zaviacasa.com"
          className="w-full rounded-[6px] bg-white px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted focus:ring-2 focus:ring-chocolate/30 focus:outline-none"
        />
      </div>

      <div>
        <label
          htmlFor="admin-login-password"
          className="block text-xs font-medium text-foreground mb-1.5"
        >
          Password
        </label>
        <PasswordInput
          id="admin-login-password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          placeholder="••••••••"
          className="w-full rounded-[6px] bg-white px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted focus:ring-2 focus:ring-chocolate/30 focus:outline-none"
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

