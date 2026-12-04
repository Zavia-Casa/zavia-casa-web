"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { sanitizeInternalRedirectPath } from "@/lib/utils";
import { PasswordInput } from "@/components/ui/PasswordInput";
import {
  signInAction,
  signUpAction,
  signOutAction,
  requestPasswordResetAction,
  updatePasswordAction,
  updateProfileAction,
} from "@/actions/auth";

export function LoginForm({
  redirectTo,
  onSuccess,
  onForgotPasswordClick,
}: {
  redirectTo?: string;
  onSuccess?: () => void;
  onForgotPasswordClick?: () => void;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await signInAction({ email, password });
      if (!result.success) {
        setError(result.error.message);
        return;
      }
      onSuccess?.();
      const target = sanitizeInternalRedirectPath(
        redirectTo,
        result.data.redirectTo
      );
      router.push(target);
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-4">
      <div>
        <label htmlFor="login-email" className="block text-xs font-medium text-foreground mb-1.5">
          Email Address
        </label>
        <input
          id="login-email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          placeholder="you@example.com"
          className="w-full rounded-[5px] bg-white px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted focus:ring-2 focus:ring-chocolate/30 focus:outline-none"
        />
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label htmlFor="login-password" className="block text-xs font-medium text-foreground">
            Password
          </label>
          <Link
            href="/forgot-password"
            onClick={onForgotPasswordClick}
            className="text-[11px] text-muted hover:text-chocolate underline underline-offset-4"
          >
            Forgot password?
          </Link>
        </div>
        <PasswordInput
          id="login-password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          placeholder="••••••••"
          className="w-full rounded-[5px] bg-white px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted focus:ring-2 focus:ring-chocolate/30 focus:outline-none"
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
        className="w-full rounded-[5px] bg-chocolate py-2.5 text-sm font-medium text-cream-light hover:bg-espresso transition-colors disabled:opacity-60"
      >
        {isPending ? "Signing In..." : "Sign In"}
      </button>
    </form>
  );
}

export function RegisterForm({ onSuccess }: { onSuccess?: () => void } = {}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [verificationSent, setVerificationSent] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await signUpAction({ fullName, email, password });
      if (!result.success) {
        setError(result.error.message);
        return;
      }
      if (result.data.requiresEmailVerification) {
        setVerificationSent(true);
        return;
      }
      onSuccess?.();
      router.push("/account");
      router.refresh();
    });
  }

  if (verificationSent) {
    return (
      <div className="mt-6 rounded-[6px] bg-white p-4 text-xs leading-relaxed text-foreground">
        <p className="font-medium">Verify your email address</p>
        <p className="mt-1 text-muted">
          We sent a confirmation link to your email. Please verify your address to
          access your account.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-4">
      <div>
        <label htmlFor="reg-name" className="block text-xs font-medium text-foreground mb-1.5">
          Full Name
        </label>
        <input
          id="reg-name"
          type="text"
          autoComplete="name"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          required
          placeholder="Your full name"
          className="w-full rounded-[5px] bg-white px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted focus:ring-2 focus:ring-chocolate/30 focus:outline-none"
        />
      </div>

      <div>
        <label htmlFor="reg-email" className="block text-xs font-medium text-foreground mb-1.5">
          Email Address
        </label>
        <input
          id="reg-email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          placeholder="you@example.com"
          className="w-full rounded-[5px] bg-white px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted focus:ring-2 focus:ring-chocolate/30 focus:outline-none"
        />
      </div>

      <div>
        <label htmlFor="reg-password" className="block text-xs font-medium text-foreground mb-1.5">
          Password
        </label>
        <PasswordInput
          id="reg-password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={8}
          placeholder="Minimum 8 characters"
          className="w-full rounded-[5px] bg-white px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted focus:ring-2 focus:ring-chocolate/30 focus:outline-none"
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
        className="w-full rounded-[5px] bg-chocolate py-2.5 text-sm font-medium text-cream-light hover:bg-espresso transition-colors disabled:opacity-60"
      >
        {isPending ? "Creating Account..." : "Create Account"}
      </button>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [isPending, startTransition] = useTransition();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    startTransition(async () => {
      const result = await requestPasswordResetAction({ email });
      if (!result.success) {
        setError(result.error.message);
        return;
      }
      setMessage(result.data.message);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-4">
      <div>
        <label htmlFor="forgot-email" className="block text-xs font-medium text-foreground mb-1.5">
          Email Address
        </label>
        <input
          id="forgot-email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          placeholder="you@example.com"
          className="w-full rounded-[5px] border border-border-strong/70 bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted focus:border-chocolate focus:outline-none"
        />
      </div>

      {error && (
        <p className="text-xs text-[#8A2C2C]" role="alert">
          {error}
        </p>
      )}
      {message && (
        <p className="text-xs text-foreground bg-ivory border border-border-strong rounded-[5px] p-3">
          {message}
        </p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="w-full rounded-[5px] bg-chocolate py-2.5 text-sm font-medium text-cream-light hover:bg-espresso transition-colors disabled:opacity-60"
      >
        {isPending ? "Sending Link..." : "Send Recovery Link"}
      </button>
    </form>
  );
}

export function ResetPasswordForm() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await updatePasswordAction({ password, confirmPassword });
      if (!result.success) {
        setError(result.error.message);
        return;
      }
      router.push("/account");
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-4">
      <div>
        <label htmlFor="new-password" className="block text-xs font-medium text-foreground mb-1.5">
          New Password
        </label>
        <PasswordInput
          id="new-password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={8}
          placeholder="Minimum 8 characters"
          className="w-full rounded-[5px] bg-white px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted focus:ring-2 focus:ring-chocolate/30 focus:outline-none"
        />
      </div>

      <div>
        <label htmlFor="confirm-password" className="block text-xs font-medium text-foreground mb-1.5">
          Confirm Password
        </label>
        <PasswordInput
          id="confirm-password"
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
          minLength={8}
          placeholder="Re-enter password"
          className="w-full rounded-[5px] border border-border-strong/70 bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted focus:border-chocolate focus:outline-none"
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
        className="w-full rounded-[5px] bg-chocolate py-2.5 text-sm font-medium text-cream-light hover:bg-espresso transition-colors disabled:opacity-60"
      >
        {isPending ? "Updating..." : "Update Password"}
      </button>
    </form>
  );
}

export function ProfileForm({
  initialFullName,
  initialPhone,
}: {
  initialFullName: string;
  initialPhone: string;
}) {
  const [isPending, startTransition] = useTransition();
  const [fullName, setFullName] = useState(initialFullName);
  const [phone, setPhone] = useState(initialPhone);
  const [status, setStatus] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus(null);
    startTransition(async () => {
      const result = await updateProfileAction({ fullName, phone });
      if (!result.success) {
        setStatus({ type: "err", text: result.error.message });
        return;
      }
      setStatus({ type: "ok", text: result.data.message });
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="profile-name" className="block text-xs font-medium text-foreground mb-1.5">
          Full Name
        </label>
        <input
          id="profile-name"
          type="text"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          required
          className="w-full rounded-[5px] border border-border-strong/70 bg-background px-3.5 py-2.5 text-sm text-foreground focus:border-chocolate focus:outline-none"
        />
      </div>

      <div>
        <label htmlFor="profile-phone" className="block text-xs font-medium text-foreground mb-1.5">
          Phone Number (optional)
        </label>
        <input
          id="profile-phone"
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="+919876543210"
          className="w-full rounded-[5px] border border-border-strong/70 bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted focus:border-chocolate focus:outline-none"
        />
      </div>

      {status && (
        <p
          role={status.type === "err" ? "alert" : "status"}
          className={
            status.type === "err"
              ? "text-xs text-[#8A2C2C]"
              : "text-xs text-foreground"
          }
        >
          {status.text}
        </p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="rounded-[5px] bg-chocolate px-5 py-2.5 text-xs sm:text-sm font-medium text-cream-light hover:bg-espresso transition-colors disabled:opacity-60"
      >
        {isPending ? "Saving..." : "Save Profile"}
      </button>
    </form>
  );
}

export function SignOutButton() {
  const [isPending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={() => startTransition(() => signOutAction())}
      className="rounded-[5px] border border-border-strong px-4 py-2 text-xs font-medium text-foreground hover:border-chocolate hover:text-chocolate transition-colors disabled:opacity-60"
    >
      {isPending ? "Signing Out..." : "Sign Out"}
    </button>
  );
}
