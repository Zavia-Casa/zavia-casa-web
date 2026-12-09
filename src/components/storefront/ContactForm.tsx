"use client";

import { useState } from "react";
import { CheckCircle2, Send } from "lucide-react";
import { z } from "zod";
import { emailSchema, sanitizedString } from "@/lib/validations/common";

const contactSchema = z.object({
  name: sanitizedString(2, 100),
  email: emailSchema,
  subject: sanitizedString(3, 150),
  message: sanitizedString(10, 2000),
});

export function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const inputClass =
    "w-full rounded-[6px] bg-white px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted ring-1 ring-taupe/40 focus:ring-2 focus:ring-chocolate/40 focus:outline-none transition-shadow";

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = contactSchema.safeParse({ name, email, subject, message });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please check your details.");
      return;
    }
    setError(null);
    setSubmitted(true);
    setName("");
    setEmail("");
    setSubject("");
    setMessage("");
  }

  if (submitted) {
    return (
      <div className="rounded-[8px] bg-white p-6 sm:p-8 text-center space-y-3 ring-1 ring-taupe/30">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-ivory text-chocolate">
          <CheckCircle2 className="h-5 w-5" />
        </div>
        <p className="font-serif text-2xl text-foreground">Message received</p>
        <p className="text-sm text-muted max-w-sm mx-auto">
          Thank you for reaching out to Zavia Casa. Our care team responds within
          24 business hours.
        </p>
        <div className="pt-2">
          <button
            type="button"
            onClick={() => setSubmitted(false)}
            className="rounded-[6px] bg-chocolate px-5 py-2.5 text-xs font-medium text-cream-light hover:bg-espresso transition-colors cursor-pointer"
          >
            Send another message
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="contact-name"
            className="block text-xs font-medium text-foreground mb-1.5"
          >
            Full Name *
          </label>
          <input
            id="contact-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            placeholder="Enter your full name"
            className={inputClass}
          />
        </div>
        <div>
          <label
            htmlFor="contact-email"
            className="block text-xs font-medium text-foreground mb-1.5"
          >
            Email Address *
          </label>
          <input
            id="contact-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder="Enter email address"
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="contact-subject"
          className="block text-xs font-medium text-foreground mb-1.5"
        >
          Subject *
        </label>
        <input
          id="contact-subject"
          type="text"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          required
          placeholder="Enter subject"
          className={inputClass}
        />
      </div>

      <div>
        <label
          htmlFor="contact-message"
          className="block text-xs font-medium text-foreground mb-1.5"
        >
          Message *
        </label>
        <textarea
          id="contact-message"
          rows={5}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          required
          placeholder="Enter your message"
          className={inputClass}
        />
      </div>

      {error && (
        <p
          className="rounded-[6px] bg-[#FDF4F4] px-3.5 py-2 text-xs text-[#8A2C2C] ring-1 ring-[#8A2C2C]/25"
          role="alert"
        >
          {error}
        </p>
      )}

      <button
        type="submit"
        className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-[6px] bg-chocolate px-6 py-3 text-sm font-medium text-cream-light hover:bg-espresso transition-colors cursor-pointer"
      >
        <Send className="h-4 w-4" />
        <span>Send Message</span>
      </button>
    </form>
  );
}
