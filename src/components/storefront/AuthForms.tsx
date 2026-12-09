"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, KeyRound, LogOut, Mail } from "lucide-react";
import { sanitizeInternalRedirectPath } from "@/lib/utils";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { createClient } from "@/lib/supabase/client";
import {
  signInAction,
  signUpAction,
  signOutAction,
  requestPasswordResetAction,
  resetPasswordWithOtpAction,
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
          placeholder="Enter email address"
          className="w-full rounded-[5px] bg-white px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted ring-1 ring-taupe/35 focus:ring-2 focus:ring-chocolate/40 focus:outline-none"
        />
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label htmlFor="login-password" className="block text-xs font-medium text-foreground">
            Password
          </label>
          {onForgotPasswordClick ? (
            <button
              type="button"
              onClick={onForgotPasswordClick}
              className="text-[11px] text-muted hover:text-chocolate underline underline-offset-4 cursor-pointer"
            >
              Forgot password?
            </button>
          ) : (
            <Link
              href="/forgot-password"
              className="text-[11px] text-muted hover:text-chocolate underline underline-offset-4"
            >
              Forgot password?
            </Link>
          )}
        </div>
        <PasswordInput
          id="login-password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          placeholder="Enter password"
          className="w-full rounded-[5px] bg-white px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted ring-1 ring-taupe/35 focus:ring-2 focus:ring-chocolate/40 focus:outline-none"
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

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await signUpAction({ fullName, email, password });
      if (!result.success) {
        setError(result.error.message);
        return;
      }
      onSuccess?.();
      router.push("/account");
      router.refresh();
    });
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
          placeholder="Enter full name"
          className="w-full rounded-[5px] bg-white px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted ring-1 ring-taupe/35 focus:ring-2 focus:ring-chocolate/40 focus:outline-none"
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
          placeholder="Enter email address"
          className="w-full rounded-[5px] bg-white px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted ring-1 ring-taupe/35 focus:ring-2 focus:ring-chocolate/40 focus:outline-none"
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
          placeholder="Enter password (min 8 characters)"
          className="w-full rounded-[5px] bg-white px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted ring-1 ring-taupe/35 focus:ring-2 focus:ring-chocolate/40 focus:outline-none"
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

export function ForgotPasswordForm({
  scope = "customer",
  initialEmail = "",
  onSuccess,
}: {
  scope?: "customer" | "admin";
  initialEmail?: string;
  onSuccess?: (message: string) => void;
} = {}) {
  const [isPending, startTransition] = useTransition();
  const [step, setStep] = useState<"email" | "otp" | "done">("email");
  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  function handleRequestOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    startTransition(async () => {
      const result = await requestPasswordResetAction({ email, scope });
      if (!result.success) {
        setError(result.error.message);
        return;
      }
      setMessage(result.data.message);
      setStep("otp");
    });
  }

  function handleResendOtp() {
    setError(null);
    setMessage(null);
    startTransition(async () => {
      const result = await requestPasswordResetAction({ email, scope });
      if (!result.success) {
        setError(result.error.message);
        return;
      }
      setMessage("A fresh OTP has been sent to your registered email.");
    });
  }

  function handleResetWithOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    startTransition(async () => {
      const result = await resetPasswordWithOtpAction({
        email,
        otp,
        password,
        confirmPassword,
        scope,
      });
      if (!result.success) {
        setError(result.error.message);
        return;
      }
      setMessage(result.data.message);
      setStep("done");
      onSuccess?.(result.data.message);
    });
  }

  if (step === "done") {
    return (
      <div className="mt-6 rounded-[8px] bg-white p-5 text-center space-y-3 ring-1 ring-taupe/30">
        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-ivory text-chocolate">
          <CheckCircle2 className="h-5 w-5" />
        </div>
        <p className="text-sm font-medium text-foreground">Password Updated</p>
        <p className="text-xs text-muted">{message}</p>
      </div>
    );
  }

  if (step === "otp") {
    return (
      <form onSubmit={handleResetWithOtp} className="mt-6 space-y-4">
        <div className="flex items-center justify-between rounded-[6px] bg-white/80 px-3.5 py-2.5 text-xs ring-1 ring-taupe/30">
          <span className="truncate text-foreground font-medium">{email}</span>
          <button
            type="button"
            disabled={isPending}
            onClick={() => {
              setStep("email");
              setOtp("");
              setError(null);
              setMessage(null);
            }}
            className="shrink-0 ml-2 text-[11px] text-chocolate underline underline-offset-4 hover:text-espresso"
          >
            Change
          </button>
        </div>

        {message && (
          <p className="text-xs text-foreground bg-white rounded-[5px] p-3 ring-1 ring-taupe/30">
            {message}
          </p>
        )}

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="forgot-otp" className="block text-xs font-medium text-foreground">
              OTP Code
            </label>
            <button
              type="button"
              disabled={isPending}
              onClick={handleResendOtp}
              className="text-[11px] text-muted hover:text-chocolate underline underline-offset-4"
            >
              Resend OTP
            </button>
          </div>
          <input
            id="forgot-otp"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 8))}
            required
            placeholder="Enter 6-digit OTP"
            className="w-full rounded-[5px] bg-white px-3.5 py-2.5 text-sm tracking-[0.25em] text-center font-medium text-foreground placeholder:tracking-normal placeholder:font-normal placeholder:text-muted ring-1 ring-taupe/35 focus:ring-2 focus:ring-chocolate/40 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="forgot-new-password" className="block text-xs font-medium text-foreground mb-1.5">
            New Password
          </label>
          <PasswordInput
            id="forgot-new-password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
            placeholder="Enter new password (min 8 characters)"
            className="w-full rounded-[5px] bg-white px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted ring-1 ring-taupe/35 focus:ring-2 focus:ring-chocolate/40 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="forgot-confirm-password" className="block text-xs font-medium text-foreground mb-1.5">
            Confirm New Password
          </label>
          <PasswordInput
            id="forgot-confirm-password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            minLength={8}
            placeholder="Re-enter new password"
            className="w-full rounded-[5px] bg-white px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted ring-1 ring-taupe/35 focus:ring-2 focus:ring-chocolate/40 focus:outline-none"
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
          className="w-full inline-flex items-center justify-center gap-2 rounded-[5px] bg-chocolate py-2.5 text-sm font-medium text-cream-light hover:bg-espresso transition-colors disabled:opacity-60"
        >
          <KeyRound className="h-4 w-4" />
          <span>{isPending ? "Verifying & Updating..." : "Verify OTP & Reset Password"}</span>
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={handleRequestOtp} className="mt-6 space-y-4">
      <div>
        <label htmlFor="forgot-email" className="block text-xs font-medium text-foreground mb-1.5">
          Registered Email Address
        </label>
        <input
          id="forgot-email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          placeholder="Enter registered email"
          className="w-full rounded-[5px] bg-white px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted ring-1 ring-taupe/35 focus:ring-2 focus:ring-chocolate/40 focus:outline-none"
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
        className="w-full inline-flex items-center justify-center gap-2 rounded-[5px] bg-chocolate py-2.5 text-sm font-medium text-cream-light hover:bg-espresso transition-colors disabled:opacity-60"
      >
        <Mail className="h-4 w-4" />
        <span>{isPending ? "Sending OTP..." : "Send OTP to Email"}</span>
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
  email,
}: {
  initialFullName: string;
  initialPhone: string;
  email?: string;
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
      {email && (
        <div>
          <label className="block text-xs font-medium text-muted mb-1.5">
            Email Address
          </label>
          <input
            type="email"
            value={email}
            disabled
            className="w-full rounded-[6px] bg-beige/70 px-3.5 py-2.5 text-sm text-muted cursor-not-allowed"
          />
        </div>
      )}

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
          placeholder="Enter full name"
          className="w-full rounded-[6px] bg-white px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted ring-1 ring-taupe/40 focus:ring-2 focus:ring-chocolate/40 focus:outline-none"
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
          placeholder="Enter phone number"
          className="w-full rounded-[6px] bg-white px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted ring-1 ring-taupe/40 focus:ring-2 focus:ring-chocolate/40 focus:outline-none"
        />
      </div>

      {status && (
        <p
          role={status.type === "err" ? "alert" : "status"}
          className={
            status.type === "err"
              ? "rounded-[6px] bg-[#F6EAE7] px-3 py-2 text-xs text-[#8A2C2C]"
              : "rounded-[6px] bg-white px-3 py-2 text-xs font-medium text-chocolate ring-1 ring-taupe/30"
          }
        >
          {status.text}
        </p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="w-full sm:w-auto rounded-[6px] bg-chocolate px-6 py-2.5 text-xs sm:text-sm font-medium text-cream-light hover:bg-espresso transition-colors disabled:opacity-60"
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
      onClick={() =>
        startTransition(async () => {
          try {
            await createClient().auth.signOut();
          } catch {
            // Ignore client sign-out error; server action clears session cookies.
          }
          await signOutAction();
        })
      }
      className="inline-flex items-center gap-2 rounded-[6px] bg-white px-4 py-2.5 text-xs font-medium text-foreground ring-1 ring-taupe/45 hover:bg-chocolate hover:text-cream-light hover:ring-chocolate transition-colors disabled:opacity-60 cursor-pointer"
    >
      <LogOut className="h-3.5 w-3.5" />
      <span>{isPending ? "Signing Out..." : "Sign Out"}</span>
    </button>
  );
}
