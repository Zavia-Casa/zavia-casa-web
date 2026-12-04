"use client";

import { useState, useTransition } from "react";
import { Mail, Check } from "lucide-react";
import { emailSchema } from "@/lib/validations/common";
import { subscribeNewsletterAction } from "@/actions/newsletter";

export function NewsletterSection() {
  const [isPending, startTransition] = useTransition();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "error" | "subscribed">("idle");
  const [feedback, setFeedback] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) {
      setStatus("error");
      setFeedback(
        parsed.error.issues[0]?.message ?? "Please enter a valid email address."
      );
      return;
    }

    setStatus("idle");
    setFeedback("");

    startTransition(async () => {
      const result = await subscribeNewsletterAction(parsed.data);
      if (!result.success) {
        setStatus("error");
        setFeedback(result.error.message);
        return;
      }

      setStatus("subscribed");
      setFeedback(result.data.message);
      setEmail("");
    });
  }

  return (
    <section
      aria-label="Newsletter signup"
      className="w-full bg-beige border-t border-border"
    >
      <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 py-7 sm:py-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5 lg:gap-8">
          {/* Left Icon + Copy */}
          <div className="flex items-start sm:items-center gap-4">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[5px] border border-[#B59963]/60 bg-cream-light/60 text-[#9A7E48]">
              <Mail className="h-5 w-5" strokeWidth={1.4} />
            </span>
            <div>
              <h2 className="font-serif text-[20px] sm:text-[22px] font-medium text-foreground leading-tight">
                Join Zavia Casa
              </h2>
              <p className="mt-0.5 text-[12px] sm:text-[13px] text-foreground/80">
                Subscribe for early access to new arrivals, exclusive offers, and
                style inspiration.
              </p>
            </div>
          </div>

          {/* Right Form */}
          <div className="w-full lg:w-auto lg:min-w-[440px]">
            {status === "subscribed" ? (
              <div className="flex items-center gap-2 rounded-[5px] border border-border-strong bg-cream-light px-4 py-2.5 text-[13px] text-foreground">
                <Check className="h-4 w-4 text-chocolate shrink-0" />
                <span>{feedback}</span>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="flex gap-2">
                <label htmlFor="newsletter-email" className="sr-only">
                  Email address
                </label>
                <input
                  id="newsletter-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (status === "error") setStatus("idle");
                  }}
                  placeholder="Enter your email"
                  required
                  className="flex-1 min-w-0 rounded-[5px] border border-border-strong/70 bg-cream-light px-3.5 py-2.5 text-[13px] text-foreground placeholder:text-muted focus:border-chocolate focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={isPending}
                  className="shrink-0 rounded-[5px] bg-chocolate px-5 sm:px-6 py-2.5 text-[13px] font-medium text-cream-light hover:bg-espresso transition-colors disabled:opacity-60"
                >
                  {isPending ? "Joining..." : "Subscribe"}
                </button>
              </form>
            )}
            {status === "error" && (
              <p className="mt-1.5 text-xs text-[#8A2C2C]" role="alert">
                {feedback}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
