"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import {
  ForgotPasswordForm,
  LoginForm,
  RegisterForm,
} from "@/components/storefront/AuthForms";
import { usePresence, useScrollLock } from "@/hooks/usePresence";
import { createClient } from "@/lib/supabase/client";

type AuthModalMode = "login" | "register" | "forgot";

interface AuthModalContextValue {
  isOpen: boolean;
  mode: AuthModalMode;
  isAuthenticated: boolean;
  setAuthenticated: (authenticated: boolean) => void;
  openAuthModal: (mode?: AuthModalMode, redirectTo?: string) => void;
  closeAuthModal: () => void;
}

const AuthModalContext = createContext<AuthModalContextValue | null>(null);

export function useAuthModal() {
  const ctx = useContext(AuthModalContext);
  if (!ctx) {
    throw new Error("useAuthModal must be used inside AuthModalProvider");
  }
  return ctx;
}

export function AuthModalProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState<AuthModalMode>("login");
  const [redirectTo, setRedirectTo] = useState<string | undefined>(undefined);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const syncAuthState = useCallback(() => {
    if (typeof document !== "undefined" && !document.cookie.includes("sb-")) {
      setIsAuthenticated(false);
      return;
    }
    try {
      const supabase = createClient();
      supabase.auth
        .getUser()
        .then(({ data }) => {
          setIsAuthenticated(Boolean(data.user));
        })
        .catch(() => {
          setIsAuthenticated(false);
        });
    } catch {
      // Supabase public env not configured; default to unauthenticated.
    }
  }, []);

  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | undefined;

    syncAuthState();

    try {
      const supabase = createClient();
      const { data: listener } = supabase.auth.onAuthStateChange(
        (_event, session) => {
          if (active) setIsAuthenticated(Boolean(session?.user));
        }
      );
      unsubscribe = () => listener.subscription.unsubscribe();
    } catch {
      // Supabase public env not configured; default to unauthenticated.
    }

    const handleFocus = () => {
      if (active) syncAuthState();
    };
    window.addEventListener("focus", handleFocus);

    return () => {
      active = false;
      unsubscribe?.();
      window.removeEventListener("focus", handleFocus);
    };
  }, [syncAuthState]);

  const openAuthModal = useCallback(
    (nextMode: AuthModalMode = "login", nextRedirectTo?: string) => {
      setMode(nextMode);
      setRedirectTo(nextRedirectTo);
      setIsOpen(true);
    },
    []
  );

  const closeAuthModal = useCallback(() => {
    setIsOpen(false);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setIsOpen(false);
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  const { rendered, state } = usePresence(isOpen, 220);
  useScrollLock(isOpen);

  return (
    <AuthModalContext.Provider
      value={{
        isOpen,
        mode,
        isAuthenticated,
        setAuthenticated: setIsAuthenticated,
        openAuthModal,
        closeAuthModal,
      }}
    >
      {children}

      {rendered && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          data-state={state}
        >
          {/* Backdrop */}
          <div
            data-state={state}
            className="zc-overlay fixed inset-0 bg-espresso/45 backdrop-blur-[2px]"
            onClick={closeAuthModal}
            aria-hidden="true"
          />

          {/* Modal Dialog */}
          <div
            role="dialog"
            aria-modal="true"
            aria-label={
              mode === "login"
                ? "Sign In"
                : mode === "register"
                  ? "Create Account"
                  : "Reset Password"
            }
            data-state={state}
            className="zc-modal relative z-10 w-full max-w-md max-h-[90vh] overflow-y-auto rounded-[12px] bg-ivory p-6 sm:p-8 shadow-2xl"
          >
            <button
              type="button"
              onClick={closeAuthModal}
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
                <h2 className="mt-2 font-serif text-3xl font-normal text-foreground text-center">
                  Sign In
                </h2>
                <p className="mt-2 text-xs text-muted text-center">
                  Welcome back to Zavia Casa.
                </p>

                <LoginForm
                  redirectTo={redirectTo}
                  onSuccess={() => {
                    setIsAuthenticated(true);
                    closeAuthModal();
                  }}
                  onForgotPasswordClick={() => setMode("forgot")}
                />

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
            ) : mode === "forgot" ? (
              <>
                <p className="text-[11px] uppercase tracking-[0.2em] text-muted text-center">
                  Password Recovery
                </p>
                <h2 className="mt-2 font-serif text-3xl font-normal text-foreground text-center">
                  Forgot Password
                </h2>
                <p className="mt-2 text-xs text-muted text-center">
                  Enter your registered email to receive a 6-digit OTP.
                </p>

                <ForgotPasswordForm
                  scope="customer"
                  onSuccess={() => {
                    setTimeout(() => setMode("login"), 1200);
                  }}
                />

                <p className="mt-5 text-center text-xs text-muted">
                  Remembered your password?{" "}
                  <button
                    type="button"
                    onClick={() => setMode("login")}
                    className="font-medium text-foreground underline underline-offset-4 hover:text-chocolate"
                  >
                    Back to Sign In
                  </button>
                </p>
              </>
            ) : (
              <>
                <p className="text-[11px] uppercase tracking-[0.2em] text-muted text-center">
                  Join Zavia Casa
                </p>
                <h2 className="mt-2 font-serif text-3xl font-normal text-foreground text-center">
                  Create Account
                </h2>
                <p className="mt-2 text-xs text-muted text-center">
                  Enjoy seamless checkout and order tracking.
                </p>

                <RegisterForm onSuccess={closeAuthModal} />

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
      )}
    </AuthModalContext.Provider>
  );
}

/**
 * Navigates to /account when signed in, or opens the Sign In popup directly
 * on the current page when signed out (avoiding a redirect to /login).
 */
export function AccountLink({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const router = useRouter();
  const { isAuthenticated, openAuthModal } = useAuthModal();

  return (
    <button
      type="button"
      onClick={() => {
        if (isAuthenticated) {
          router.push("/account");
        } else {
          openAuthModal("login", "/account");
        }
      }}
      className={className}
    >
      {children}
    </button>
  );
}


