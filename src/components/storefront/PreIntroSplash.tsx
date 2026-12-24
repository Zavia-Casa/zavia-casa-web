"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const INTRO_STORAGE_KEY = "zc_intro_shown_v1";
const FADE_START_MS = 220;
const REMOVE_MS = 450;

function markIntroSeen() {
  try {
    window.sessionStorage.setItem(INTRO_STORAGE_KEY, "1");
  } catch {
    // Ignore storage errors in private browsing
  }
}

export function PreIntroSplash() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [phase, setPhase] = useState<"showing" | "exiting" | "hidden">(
    isHome ? "showing" : "hidden"
  );

  useEffect(() => {
    if (!isHome) {
      markIntroSeen();
      document.documentElement.classList.add("zc-intro-done");
      return;
    }

    const alreadyDone = document.documentElement.classList.contains(
      "zc-intro-done"
    );
    if (alreadyDone) {
      const rafId = window.requestAnimationFrame(() => {
        setPhase("hidden");
      });
      return () => window.cancelAnimationFrame(rafId);
    }

    const fadeTimer = window.setTimeout(() => {
      markIntroSeen();
      setPhase("exiting");
    }, FADE_START_MS);

    const removeTimer = window.setTimeout(() => {
      document.documentElement.classList.add("zc-intro-done");
      setPhase("hidden");
    }, REMOVE_MS);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(removeTimer);
    };
  }, []);

  function dismissIntro() {
    markIntroSeen();
    setPhase("exiting");
    window.setTimeout(() => {
      document.documentElement.classList.add("zc-intro-done");
      setPhase("hidden");
    }, 200);
  }

  useEffect(() => {
    if (phase === "hidden") return;
    if (document.documentElement.classList.contains("zc-intro-done")) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        dismissIntro();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [phase]);

  if (phase === "hidden") {
    return null;
  }

  return (
    <div
      role="status"
      aria-label="Welcome to Zavia Casa"
      onClick={dismissIntro}
      className={cn(
        "zc-pre-intro fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#F5EFE6] px-6 transition-opacity duration-600 ease-out cursor-pointer select-none",
        phase === "exiting" ? "opacity-0 pointer-events-none" : "opacity-100"
      )}
      style={{
        backgroundImage:
          "radial-gradient(circle at 50% 45%, rgba(255, 255, 255, 0.72) 0%, rgba(243, 237, 229, 0.96) 60%, rgba(236, 227, 216, 1) 100%)",
      }}
    >
      <div className="flex flex-col items-center text-center">
        <div className="zc-intro-logo">
          <Image
            src="/logo/logo.png"
            alt="ZAVIA CASA"
            width={1315}
            height={1197}
            priority
            sizes="180px"
            className="h-28 sm:h-36 w-auto object-contain drop-shadow-[0_6px_24px_rgba(46,32,24,0.08)]"
          />
        </div>
      </div>
    </div>
  );
}
