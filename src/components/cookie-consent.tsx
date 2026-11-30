"use client";

import Link from "next/link";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { Analytics } from "@vercel/analytics/next";
import {
  allowsAnalytics,
  readConsentFromDocument,
  writeConsentCookie,
  type ConsentChoice,
} from "@/lib/cookie-consent";

type ConsentContextValue = {
  consent: ConsentChoice | null;
  setConsent: (choice: ConsentChoice) => void;
};

const ConsentContext = createContext<ConsentContextValue | null>(null);

const consentListeners = new Set<() => void>();

function subscribeConsent(callback: () => void) {
  consentListeners.add(callback);
  return () => {
    consentListeners.delete(callback);
  };
}

function notifyConsentChange() {
  for (const listener of consentListeners) {
    listener();
  }
}

export function CookieConsentProvider({ children }: { children: ReactNode }) {
  const snapshot = useSyncExternalStore<ConsentChoice | null | undefined>(
    subscribeConsent,
    readConsentFromDocument,
    () => undefined,
  );
  const ready = snapshot !== undefined;
  const consent = snapshot ?? null;

  const setConsent = useCallback((choice: ConsentChoice) => {
    writeConsentCookie(choice);
    notifyConsentChange();
  }, []);

  const value = useMemo(() => ({ consent, setConsent }), [consent, setConsent]);

  return (
    <ConsentContext.Provider value={value}>
      {children}
      {allowsAnalytics(consent) ? <Analytics /> : null}
      {ready && consent === null ? <CookieBanner onChoose={setConsent} /> : null}
    </ConsentContext.Provider>
  );
}

function CookieBanner({
  onChoose,
}: {
  onChoose: (choice: ConsentChoice) => void;
}) {
  return (
    <div
      className="fixed inset-x-4 bottom-4 z-[60] mx-auto max-w-4xl rounded-2xl border border-line bg-white/95 p-4 shadow-2xl shadow-black/10 backdrop-blur-md sm:inset-x-6 sm:bottom-6 sm:p-5"
      role="dialog"
      aria-labelledby="cookie-banner-title"
      aria-describedby="cookie-banner-desc"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
        <div className="min-w-0 text-xs leading-relaxed text-neutral-600 sm:text-sm">
          <p id="cookie-banner-title" className="font-semibold text-ink">
            Cookies &amp; privacy
          </p>
          <p id="cookie-banner-desc" className="mt-1">
            Essential cookies keep sign-in, bag, and checkout working. Optional
            analytics help us improve the storefront.{" "}
            <Link
              href="/privacy"
              className="font-medium text-ink underline decoration-neutral-300 underline-offset-4 hover:decoration-ink"
            >
              Privacy policy
            </Link>
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onChoose("essential")}
            className="rounded-full border border-neutral-300 bg-white px-4 py-2.5 text-xs font-medium text-ink transition hover:border-ink"
          >
            Essential only
          </button>
          <button
            type="button"
            onClick={() => onChoose("all")}
            className="rounded-full border border-ink bg-ink px-5 py-2.5 text-xs font-medium text-paper transition hover:bg-neutral-800"
          >
            Accept all
          </button>
        </div>
      </div>
    </div>
  );
}

export function useCookieConsent() {
  const ctx = useContext(ConsentContext);
  if (!ctx) {
    throw new Error(
      "useCookieConsent must be used within CookieConsentProvider",
    );
  }
  return ctx;
}
