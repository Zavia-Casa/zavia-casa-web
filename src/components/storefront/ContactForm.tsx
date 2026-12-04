"use client";

import { useState } from "react";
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
      <div className="rounded-[8px] border border-border-strong bg-ivory p-6 text-sm text-foreground">
        <p className="font-serif text-xl">Message received</p>
        <p className="mt-2 text-muted">
          Thank you for reaching out to Zavia Casa. Our care team responds within
          24 business hours.
        </p>
        <button
          type="button"
          onClick={() => setSubmitted(false)}
          className="mt-4 rounded-[5px] bg-chocolate px-4 py-2 text-xs font-medium text-cream-light"
        >
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="contact-name" className="block text-xs font-medium text-foreground mb-1.5">
            Full Name
          </label>
          <input
            id="contact-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            placeholder="Your name"
            className="w-full rounded-[5px] border border-border-strong/70 bg-cream-light px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted focus:border-chocolate focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="contact-email" className="block text-xs font-medium text-foreground mb-1.5">
            Email Address
          </label>
          <input
            id="contact-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder="you@example.com"
            className="w-full rounded-[5px] border border-border-strong/70 bg-cream-light px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted focus:border-chocolate focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label htmlFor="contact-subject" className="block text-xs font-medium text-foreground mb-1.5">
          Subject
        </label>
        <input
          id="contact-subject"
          type="text"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          required
          placeholder="Order inquiry, sizing, returns..."
          className="w-full rounded-[5px] border border-border-strong/70 bg-cream-light px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted focus:border-chocolate focus:outline-none"
        />
      </div>

      <div>
        <label htmlFor="contact-message" className="block text-xs font-medium text-foreground mb-1.5">
          Message
        </label>
        <textarea
          id="contact-message"
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          required
          placeholder="How can we assist you?"
          className="w-full rounded-[5px] border border-border-strong/70 bg-cream-light px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted focus:border-chocolate focus:outline-none"
        />
      </div>

      {error && (
        <p className="text-xs text-[#8A2C2C]" role="alert">
          {error}
        </p>
      )}

      <button
        type="submit"
        className="rounded-[5px] bg-chocolate px-6 py-2.5 text-sm font-medium text-cream-light hover:bg-espresso transition-colors"
      >
        Send Message
      </button>
    </form>
  );
}
