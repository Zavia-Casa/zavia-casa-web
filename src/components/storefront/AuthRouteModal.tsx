"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { LoginForm, RegisterForm } from "@/components/storefront/AuthForms";
import { useScrollLock } from "@/hooks/usePresence";

interface AuthRouteModalProps {
  initialMode: "login" | "register";
  redirectTo?: string;
}

/**
 * Renders /login and /register as a centered popup modal overlay so customer
 * sign-in always appears as a modal even when navigated to directly.
 */
export function AuthRouteModal({
  initialMode,
  redirectTo,
}: AuthRouteModalProps) {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">(initialMode);
  useScrollLock(true);

  function handleClose() {
    router.push("/");
  }

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") router.push("/");
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [router]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      data-state="open"
    >
      {/* Dimmed Backdrop */}
      <div
        data-state="open"
        className="zc-overlay fixed inset-0 bg-espresso/45 backdrop-blur-[2px]"
        onClick={handleClose}
        aria-hidden="true"
      />

      {/* Popup Modal Card */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={mode === "login" ? "Sign In" : "Create Account"}
        data-state="open"
        className="zc-modal relative z-10 w-full max-w-md max-h-[90vh] overflow-y-auto rounded-[12px] bg-ivory p-6 sm:p-8 shadow-2xl"
      >
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close sign in dialog"
          className="absolute top-4 right-4 rounded-full p-1.5 text-muted hover:bg-beige hover:text-foreground transition-colors"
        >
          <X className="h-4 w-4" />
        </button>

        {mode === "login" ? (
          <>
            <p className="text-[11px] uppercase tracking-[0.2em] text-muted text-center">
              Account
            </p>
            <h1 className="mt-2 font-serif text-3xl font-normal text-foreground text-center">
              Sign In
            </h1>
            <p className="mt-2 text-xs text-muted text-center">
              Welcome back to Zavia Casa.
            </p>

            <LoginForm redirectTo={redirectTo} />

            <p className="mt-5 text-center text-xs text-muted">
              New to Zavia Casa?{" "}
              <button
                type="button"
                onClick={() => setMode("register")}
                className="font-medium text-foreground underline underline-offset-4 hover:text-chocolate"
              >
                Create an account
              </button>
            </p>
          </>
        ) : (
          <>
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
              <button
                type="button"
                onClick={() => setMode("login")}
                className="font-medium text-foreground underline underline-offset-4 hover:text-chocolate"
              >
                Sign in
              </button>
            </p>
          </>
        )}
      </div>
    </div>
  );
}

