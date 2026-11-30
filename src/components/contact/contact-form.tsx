"use client";

import { useState, useTransition, type FormEvent } from "react";
import { submitContact } from "@/actions/contact";
import { site, whatsappHref } from "@/lib/site";
import { ui } from "@/lib/ui";

export function ContactForm() {
  const [pending, startTransition] = useTransition();
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setError("");

    startTransition(async () => {
      const result = await submitContact({
        name: String(data.get("name") ?? ""),
        email: String(data.get("email") ?? ""),
        phone: String(data.get("phone") ?? ""),
        message: String(data.get("message") ?? ""),
      });

      if (result.error) {
        setError(result.error);
        return;
      }

      form.reset();
      setSent(true);
    });
  }

  return (
    <section className="min-w-0 rounded-3xl border border-line bg-white p-6 sm:p-8">
      <p className={ui.eyebrowPlain}>Studio Desk</p>
      <h2 className="mt-3 font-sans text-2xl font-semibold tracking-[-0.025em] text-ink sm:text-3xl">
        Send a note
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-neutral-600">
        Orders, wholesale, or studio questions. We reply by email — WhatsApp is
        faster if you need us today.
      </p>

      {sent ? (
        <div className="mt-8 rounded-2xl bg-paper-2 px-6 py-10 text-center">
          <div
            className="mx-auto flex size-12 items-center justify-center rounded-full bg-ink text-paper"
            aria-hidden
          >
            <svg
              viewBox="0 0 24 24"
              className="size-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path
                d="M5 13l4 4L19 7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <p className="mt-5 font-sans text-2xl font-semibold tracking-[-0.025em] text-ink">
            Note received
          </p>
          <p className="mx-auto mt-2.5 max-w-sm text-sm leading-relaxed text-neutral-600">
            We’ll reply to the email you left. For same-day help, message us on
            WhatsApp.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <a
              href={whatsappHref(
                "Hi Yas Beauty Allure — following up on my note.",
              )}
              target="_blank"
              rel="noopener noreferrer"
              className={`${ui.btnPrimary} group`}
            >
              <span>WhatsApp</span>
              <span className={ui.ctaArrowCircle} aria-hidden>
                →
              </span>
            </a>
            <button
              type="button"
              onClick={() => setSent(false)}
              className={ui.btnSecondary}
            >
              Send another
            </button>
          </div>
        </div>
      ) : (
        <form className="mt-7 space-y-5" onSubmit={onSubmit}>
          <div className="grid gap-5 sm:grid-cols-2">
            <label className={ui.fieldLabel}>
              Name
              <input
                name="name"
                required
                autoComplete="name"
                placeholder="Your name"
                className={ui.fieldInput}
              />
            </label>
            <label className={ui.fieldLabel}>
              Email
              <input
                name="email"
                type="email"
                required
                autoComplete="email"
                placeholder="you@email.com"
                className={ui.fieldInput}
              />
            </label>
          </div>
          <label className={ui.fieldLabel}>
            Phone{" "}
            <span className="font-normal text-muted">(optional)</span>
            <input
              name="phone"
              type="tel"
              autoComplete="tel"
              placeholder={site.phone}
              className={ui.fieldInput}
            />
          </label>
          <label className={ui.fieldLabel}>
            Message
            <textarea
              name="message"
              required
              minLength={12}
              rows={5}
              placeholder="An order, a booking question, or the day you want to visit."
              className={`${ui.fieldInput} resize-y`}
            />
          </label>

          {error ? (
            <p
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={pending}
            className={`${ui.btnPrimary} group w-full`}
          >
            <span>{pending ? "Sending…" : "Send note"}</span>
            {!pending ? (
              <span className={ui.ctaArrowCircle} aria-hidden>
                →
              </span>
            ) : null}
          </button>
        </form>
      )}
    </section>
  );
}
