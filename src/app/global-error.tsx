"use client";

import Link from "next/link";
import { useEffect } from "react";

type ErrorWithDigest = Error & { digest?: string };

export default function GlobalError({
  error,
  retry,
  reset,
}: {
  error: unknown;
  retry?: () => void;
  reset?: () => void;
}) {
  useEffect(() => {
    console.error("[global-error]", error);
  }, [error]);

  const digest =
    error instanceof Error && "digest" in error
      ? (error as ErrorWithDigest).digest
      : undefined;

  function handleRetry() {
    if (typeof retry === "function") {
      retry();
      return;
    }
    if (typeof reset === "function") {
      reset();
      return;
    }
    window.location.reload();
  }

  return (
    <html lang="en">
      <head>
        <title>Something went wrong | Yas Beauty Allure</title>
      </head>
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#ffffff",
          color: "#0a0a0a",
          fontFamily:
            "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
          padding: "32px 16px",
          WebkitFontSmoothing: "antialiased",
        }}
      >
        <main
          style={{
            width: "100%",
            maxWidth: "480px",
            textAlign: "center",
          }}
        >
          <Link
            href="/"
            style={{
              display: "inline-block",
              fontSize: "12px",
              fontWeight: 600,
              letterSpacing: "0.22em",
              textTransform: "uppercase",
              color: "#0a0a0a",
              textDecoration: "none",
            }}
          >
            Yas Beauty Allure
          </Link>

          <div
            style={{
              marginTop: "32px",
              borderRadius: "24px",
              border: "1px solid #e5e5e7",
              backgroundColor: "#ffffff",
              padding: "48px 32px",
            }}
          >
            <p
              style={{
                display: "inline-block",
                margin: 0,
                padding: "6px 14px",
                borderRadius: "9999px",
                border: "1px solid #e5e5e7",
                backgroundColor: "#f6f6f7",
                fontSize: "11px",
                fontWeight: 500,
                letterSpacing: "0.04em",
                color: "#404040",
              }}
            >
              Temporary issue
            </p>
            <h1
              style={{
                marginTop: "20px",
                marginBottom: 0,
                fontSize: "30px",
                fontWeight: 600,
                lineHeight: 1.1,
                letterSpacing: "-0.03em",
                color: "#0a0a0a",
              }}
            >
              Something <span style={{ color: "#71717a", fontWeight: 400 }}>went wrong.</span>
            </h1>
            <p
              style={{
                marginTop: "14px",
                marginBottom: 0,
                fontSize: "14px",
                lineHeight: 1.6,
                color: "#52525b",
              }}
            >
              We hit an unexpected snag. Please try again or return to the
              studio home page.
            </p>
            {digest ? (
              <p
                style={{
                  marginTop: "14px",
                  marginBottom: 0,
                  fontSize: "11px",
                  fontFamily: "monospace",
                  color: "#71717a",
                }}
              >
                Reference · {digest}
              </p>
            ) : null}

            <div
              style={{
                marginTop: "28px",
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "center",
                gap: "12px",
              }}
            >
              <button
                type="button"
                onClick={handleRetry}
                style={{
                  minHeight: "48px",
                  padding: "12px 26px",
                  borderRadius: "9999px",
                  border: "1px solid #0a0a0a",
                  backgroundColor: "#0a0a0a",
                  color: "#ffffff",
                  fontSize: "13px",
                  fontWeight: 500,
                  cursor: "pointer",
                }}
              >
                Try again
              </button>
              <Link
                href="/"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  minHeight: "48px",
                  padding: "0 26px",
                  borderRadius: "9999px",
                  border: "1px solid #d4d4d8",
                  backgroundColor: "#ffffff",
                  color: "#0a0a0a",
                  fontSize: "13px",
                  fontWeight: 500,
                  textDecoration: "none",
                }}
              >
                Return home
              </Link>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}
