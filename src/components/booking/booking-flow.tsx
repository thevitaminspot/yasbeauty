"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  cancelUnpaidBookingRequest,
  createBookingRequest,
  listPreferredSlots,
} from "@/actions/booking";
import { DateField } from "@/components/ui/date-field";
import { Spinner } from "@/components/ui/spinner";
import { hasSlashPrice } from "@/components/service-price";
import {
  bookingDepositNaira,
  isTrainingService,
} from "@/lib/booking-deposit";
import { openPaystackCheckout } from "@/lib/paystack-popup";
import { formatNairaLabel } from "@/lib/site";
import type { StudioService } from "@/lib/services";
import {
  cohortLabel,
  type TrainingSettings,
} from "@/lib/training-types";
import { ui } from "@/lib/ui";

type Slot = { id: string; label: string };

const procedureSteps = [
  "Choose a service",
  "Date & time",
  "Your details",
  "Review",
] as const;

const trainingSteps = [
  "Choose a service",
  "Next cohort",
  "Your details",
  "Review",
] as const;

const stepShortProcedure = ["Service", "Schedule", "Details", "Review"] as const;
const stepShortTraining = ["Service", "Cohort", "Details", "Review"] as const;

const field = ui.fieldInput;
const labelCls = ui.fieldLabel;

function todayIso() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function StepProgressPills({
  step,
  labels,
  onSelectStep,
}: {
  step: number;
  labels: readonly string[];
  onSelectStep: (index: number) => void;
}) {
  return (
    <div
      role="progressbar"
      aria-valuenow={step + 1}
      aria-valuemin={1}
      aria-valuemax={labels.length}
      aria-label={`Step ${step + 1} of ${labels.length}: ${labels[step]}`}
    >
      <ol className="grid grid-cols-4 gap-1.5 sm:gap-2">
        {labels.map((label, index) => {
          const active = index === step;
          const done = index < step;
          return (
            <li key={label} className="min-w-0">
              <button
                type="button"
                disabled={!done}
                onClick={() => {
                  if (done) onSelectStep(index);
                }}
                className={`flex w-full items-center justify-center gap-1.5 rounded-full px-2 py-2 text-[11px] font-medium transition sm:px-3 ${
                  active
                    ? "bg-ink text-paper"
                    : done
                      ? "bg-paper-2 text-ink hover:bg-paper-3"
                      : "border border-line bg-white text-muted disabled:cursor-default"
                }`}
              >
                <span className="tabular-nums">{index + 1}</span>
                <span className="hidden truncate sm:inline">{label}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function BookingFlow({
  services,
  initialServiceSlug,
  trainingSettings,
}: {
  services: StudioService[];
  initialServiceSlug?: string;
  trainingSettings: TrainingSettings;
}) {
  const preselected =
    Boolean(initialServiceSlug) &&
    services.some((s) => s.slug === initialServiceSlug);

  const [step, setStep] = useState(preselected ? 1 : 0);
  const [slug, setSlug] = useState(preselected ? initialServiceSlug! : "");
  const [date, setDate] = useState("");
  const [slots, setSlots] = useState<Slot[]>([]);
  const [dateError, setDateError] = useState("");
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [cohortId, setCohortId] = useState("");
  const [details, setDetails] = useState({
    name: "",
    email: "",
    phone: "",
    notes: "",
  });
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [paying, setPaying] = useState(false);
  const router = useRouter();
  const topRef = useRef<HTMLDivElement>(null);
  const skipScroll = useRef(true);

  const service = useMemo(
    () => services.find((s) => s.slug === slug),
    [services, slug],
  );

  const training = Boolean(service && isTrainingService(service));
  const steps = training ? trainingSteps : procedureSteps;
  const stepShort = training ? stepShortTraining : stepShortProcedure;
  const depositNaira = service ? bookingDepositNaira(service) : 0;

  const effectiveCohortId = useMemo(() => {
    if (!training || trainingSettings.mode === "tba") return "";
    if (trainingSettings.cohorts.some((c) => c.id === cohortId)) {
      return cohortId;
    }
    return trainingSettings.cohorts.length === 1
      ? trainingSettings.cohorts[0]!.id
      : "";
  }, [training, trainingSettings, cohortId]);

  const selectedCohort = useMemo(
    () => trainingSettings.cohorts.find((c) => c.id === effectiveCohortId),
    [trainingSettings.cohorts, effectiveCohortId],
  );

  const cohortReady =
    training &&
    (trainingSettings.mode === "tba" || Boolean(selectedCohort));

  const scheduleReady = training
    ? cohortReady
    : Boolean(date && slot);

  const whenLabel = training
    ? trainingSettings.mode === "tba"
      ? "Will be announced"
      : selectedCohort
        ? cohortLabel(selectedCohort)
        : ""
    : date && slot
      ? `${date} · ${slot.label}`
      : "";

  useEffect(() => {
    if (skipScroll.current) {
      skipScroll.current = false;
      return;
    }
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [step]);

  async function loadSlots(nextDate: string) {
    setDate(nextDate);
    setSlot(null);
    setDateError("");
    setLoadingSlots(true);
    const result = await listPreferredSlots(nextDate);
    setSlots(result.slots);
    if (!result.ok) setDateError(result.error);
    setLoadingSlots(false);
  }

  function back() {
    setError("");
    setStep((s) => Math.max(0, s - 1));
  }

  function next() {
    setError("");
    if (step === 0 && !service) {
      setError("Choose a service to continue.");
      return;
    }
    if (step === 1) {
      if (training) {
        if (trainingSettings.mode === "cohorts" && !selectedCohort) {
          setError("Choose a cohort to continue.");
          return;
        }
      } else if (!date || !slot) {
        setError("Select a date and time to continue.");
        return;
      }
    }
    if (step === 2) {
      if (details.name.trim().length < 2) {
        setError("Enter your full name.");
        return;
      }
      if (details.phone.trim().length < 7) {
        setError("Enter a valid phone number.");
        return;
      }
      if (!details.email.trim() || !details.email.includes("@")) {
        setError("Email is required to pay your deposit.");
        return;
      }
    }
    setStep((s) => Math.min(s + 1, steps.length - 1));
  }

  async function confirm() {
    if (!service || !scheduleReady) return;
    setPending(true);
    setError("");
    const result = await createBookingRequest({
      serviceSlug: service.slug,
      name: details.name,
      email: details.email,
      phone: details.phone,
      preferredDate: training ? undefined : date,
      preferredTime: training ? undefined : slot?.label,
      cohortId: training ? effectiveCohortId || undefined : undefined,
      notes: details.notes,
    });
    if (result.error || !result.booking) {
      setPending(false);
      setError(result.error ?? "Could not save booking.");
      return;
    }

    const bookingId = result.booking.id;
    const bookingToken = result.bookingToken;
    const cancelledMessage =
      "Payment was not completed — your booking was cancelled and not sent to the studio. You can pay the deposit from My bookings or try again below.";

    let cancelRequested = false;
    const cancelDraft = () => {
      if (cancelRequested) return;
      cancelRequested = true;
      void cancelUnpaidBookingRequest({ bookingId, bookingToken }).catch(
        () => {},
      );
    };

    setPaying(true);
    try {
      const res = await fetch("/api/paystack/booking-initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId,
          bookingToken,
        }),
      });
      const data = (await res.json()) as {
        accessCode?: string;
        authorizationUrl?: string;
        reference?: string;
        error?: string;
      };
      if (!res.ok || (!data.accessCode && !data.authorizationUrl)) {
        cancelDraft();
        setPending(false);
        setPaying(false);
        setError(cancelledMessage);
        return;
      }

      const goComplete = (ref: string) => {
        router.push(`/book/complete?reference=${encodeURIComponent(ref)}`);
      };

      if (data.accessCode) {
        await openPaystackCheckout(data.accessCode, {
          onSuccess: (tx) => {
            goComplete(tx.reference || data.reference || "");
          },
          onCancel: () => {
            cancelDraft();
            setPending(false);
            setPaying(false);
            setError(cancelledMessage);
          },
          onError: () => {
            cancelDraft();
            setPending(false);
            setPaying(false);
            setError(cancelledMessage);
          },
        });
        return;
      }

      window.location.assign(data.authorizationUrl!);
    } catch {
      cancelDraft();
      setPending(false);
      setPaying(false);
      setError(cancelledMessage);
    }
  }

  return (
    <div
      ref={topRef}
      className="max-w-full scroll-mt-24 rounded-3xl border border-line bg-white p-6 sm:p-8"
    >
      <form
        className="min-w-0 max-w-full"
        onSubmit={(e) => {
          e.preventDefault();
          if (step < steps.length - 1) next();
          else void confirm();
        }}
      >
        <header className="mb-7">
          <div className="mb-4 flex items-center justify-between gap-3">
            {step > 0 ? (
              <button
                type="button"
                onClick={back}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-1.5 text-xs font-medium text-neutral-700 transition hover:border-ink hover:text-ink"
              >
                ← Back
              </button>
            ) : (
              <span className={ui.eyebrowPlain}>
                Step {step + 1} of {steps.length}
              </span>
            )}
            <span className="rounded-full bg-paper-2 px-3 py-1 text-[11px] font-medium tabular-nums text-neutral-700">
              {step + 1} / {steps.length}
            </span>
          </div>

          <StepProgressPills
            step={step}
            labels={stepShort}
            onSelectStep={(idx) => {
              setError("");
              setStep(idx);
            }}
          />

          <h2 className="mt-6 font-sans text-2xl font-semibold tracking-[-0.025em] text-ink sm:text-[1.75rem]">
            {steps[step]}
          </h2>

          {service && step > 0 ? (
            <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-2xl bg-paper-2 px-4 py-2.5 text-xs text-neutral-600 sm:text-sm">
              <span className="font-semibold text-ink">{service.name}</span>
              <span className="text-neutral-300" aria-hidden>
                ·
              </span>
              <span className="tabular-nums">
                {hasSlashPrice(service) ? (
                  <span className="mr-1 text-neutral-400 line-through">
                    {formatNairaLabel(service.wasPrice!)}
                  </span>
                ) : null}
                From {formatNairaLabel(service.fromPrice)}
              </span>
              {whenLabel ? (
                <>
                  <span className="text-neutral-300" aria-hidden>
                    ·
                  </span>
                  <span className="font-medium text-ink">{whenLabel}</span>
                </>
              ) : null}
            </div>
          ) : null}
        </header>

        {step === 0 ? (
          <ul
            className="space-y-2.5"
            role="listbox"
            aria-label="Services"
          >
            {services.map((item) => {
              const active = item.slug === slug;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => {
                      setSlug(item.slug);
                      setSlot(null);
                      setDate("");
                      setCohortId("");
                      setError("");
                    }}
                    className={`w-full min-w-0 rounded-2xl border px-4 py-4 text-left transition-all duration-200 sm:px-5 sm:py-4 ${
                      active
                        ? "border-ink bg-ink text-paper"
                        : "border-line bg-white text-ink hover:border-neutral-400 hover:bg-paper-2/60"
                    }`}
                  >
                    <span className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="min-w-0 font-sans text-base font-semibold tracking-[-0.015em] sm:text-lg">
                        {item.name}
                      </span>
                      <span className="shrink-0 text-sm font-semibold tabular-nums">
                        {hasSlashPrice(item) ? (
                          <span
                            className={`mr-1.5 font-normal line-through ${
                              active ? "text-neutral-400" : "text-neutral-400"
                            }`}
                          >
                            {formatNairaLabel(item.wasPrice!)}
                          </span>
                        ) : null}
                        From {formatNairaLabel(item.fromPrice)}
                      </span>
                    </span>
                    <span
                      className={`mt-1.5 flex flex-wrap items-center gap-2 text-xs ${
                        active ? "text-neutral-300" : "text-muted"
                      }`}
                    >
                      <span>{item.duration}</span>
                      <span aria-hidden>·</span>
                      <span className="tabular-nums">
                        {formatNairaLabel(bookingDepositNaira(item))} deposit
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : null}

        {step === 1 && service && training ? (
          <div className="min-w-0 space-y-5">
            {trainingSettings.mode === "tba" ? (
              <div className="rounded-2xl bg-paper-2 p-5 sm:p-6">
                <p className="font-sans text-lg font-semibold tracking-[-0.02em] text-ink">
                  Next cohort — dates will be announced
                </p>
                <p className="mt-2.5 text-sm leading-relaxed text-neutral-600">
                  Pay your training deposit to hold a place. We’ll email you
                  when the next intake month is confirmed.
                </p>
              </div>
            ) : (
              <>
                <p className="text-sm leading-relaxed text-neutral-600">
                  Choose the cohort month that works for you. Exact training
                  days are confirmed by the studio after your deposit.
                </p>
                <ul className="space-y-2.5" role="listbox" aria-label="Cohorts">
                  {trainingSettings.cohorts.map((cohort) => {
                    const active = cohort.id === effectiveCohortId;
                    return (
                      <li key={cohort.id}>
                        <button
                          type="button"
                          role="option"
                          aria-selected={active}
                          onClick={() => {
                            setCohortId(cohort.id);
                            setError("");
                          }}
                          className={`w-full rounded-2xl border px-5 py-4 text-left transition-all duration-200 ${
                            active
                              ? "border-ink bg-ink text-paper"
                              : "border-line bg-white text-ink hover:border-neutral-400 hover:bg-paper-2/60"
                          }`}
                        >
                          <span className="block font-sans text-lg font-semibold tracking-[-0.015em]">
                            {cohortLabel(cohort)}
                          </span>
                          <span
                            className={`mt-1 block text-xs ${
                              active ? "text-neutral-300" : "text-muted"
                            }`}
                          >
                            Upcoming training cohort
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </div>
        ) : null}

        {step === 1 && service && !training ? (
          <div className="min-w-0 space-y-6">
            <label className={`${labelCls} min-w-0`}>
              Preferred date
              <DateField
                value={date}
                min={todayIso()}
                onChange={(e) => void loadSlots(e.target.value)}
                className="mt-2"
                inputClassName={field}
                required
              />
            </label>
            <div>
              <p className={labelCls}>Preferred time window</p>
              {!date ? (
                <p className="mt-3 rounded-2xl bg-paper-2 px-4 py-3.5 text-sm text-muted">
                  Select a date above to view available time windows.
                </p>
              ) : loadingSlots ? (
                <p className="mt-3 rounded-2xl bg-paper-2 px-4 py-3.5 text-sm text-muted">
                  Loading available times…
                </p>
              ) : dateError ? (
                <p className="mt-3 rounded-2xl bg-red-50 px-4 py-3.5 text-sm text-red-700">
                  {dateError}
                </p>
              ) : slots.length === 0 ? (
                <p className="mt-3 rounded-2xl bg-paper-2 px-4 py-3.5 text-sm text-muted">
                  No times available for that date. Try another day.
                </p>
              ) : (
                <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {slots.map((item) => {
                    const active = slot?.id === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSlot(item)}
                        className={`min-h-12 rounded-2xl border px-3 py-3 text-sm font-medium transition-all duration-200 ${
                          active
                            ? "border-ink bg-ink text-paper"
                            : "border-line bg-white text-ink hover:border-neutral-400 hover:bg-paper-2/60"
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              )}
              <p className="mt-4 text-xs leading-relaxed text-muted">
                Times are preferred windows. Final appointment confirmation is
                sent by email or phone.
              </p>
            </div>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="space-y-5">
            <label className={labelCls}>
              Full name
              <input
                required
                autoComplete="name"
                value={details.name}
                onChange={(e) =>
                  setDetails((c) => ({ ...c, name: e.target.value }))
                }
                className={field}
              />
            </label>
            <div className="grid gap-5 sm:grid-cols-2">
              <label className={labelCls}>
                Phone
                <input
                  required
                  type="tel"
                  autoComplete="tel"
                  inputMode="tel"
                  value={details.phone}
                  onChange={(e) =>
                    setDetails((c) => ({ ...c, phone: e.target.value }))
                  }
                  className={field}
                />
              </label>
              <label className={labelCls}>
                Email
                <input
                  required
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  value={details.email}
                  onChange={(e) =>
                    setDetails((c) => ({ ...c, email: e.target.value }))
                  }
                  className={field}
                />
              </label>
            </div>
            <label className={labelCls}>
              Notes{" "}
              <span className="font-normal text-muted">(optional)</span>
              <textarea
                rows={4}
                value={details.notes}
                onChange={(e) =>
                  setDetails((c) => ({ ...c, notes: e.target.value }))
                }
                placeholder={
                  training
                    ? "Experience level, goals, questions…"
                    : "First visit, patch test, skin concerns…"
                }
                className={`${field} resize-y`}
              />
            </label>
          </div>
        ) : null}

        {step === 3 && service && scheduleReady ? (
          <div className="rounded-2xl bg-paper-2 p-5 sm:p-6">
            <dl className="space-y-3.5 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="shrink-0 text-muted">Service</dt>
                <dd className="min-w-0 text-right font-semibold text-ink">
                  {service.name}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="shrink-0 text-muted">
                  {training ? "Cohort" : "When"}
                </dt>
                <dd className="min-w-0 text-right font-medium text-ink">
                  {whenLabel}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="shrink-0 text-muted">Contact</dt>
                <dd className="min-w-0 text-right text-neutral-700">
                  {details.name} · {details.phone}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="shrink-0 text-muted">Email</dt>
                <dd className="min-w-0 break-all text-right text-neutral-700">
                  {details.email}
                </dd>
              </div>
              <div className="flex justify-between gap-4 border-t border-line pt-4">
                <dt className="shrink-0 font-medium text-ink">Deposit due now</dt>
                <dd className="text-right text-base font-semibold tabular-nums text-ink">
                  {formatNairaLabel(depositNaira)}
                </dd>
              </div>
            </dl>
            <p className="mt-4 text-xs leading-relaxed text-muted">
              {training
                ? "Deposit holds your training place. Cohort dates confirmed by email."
                : "Deposit holds your request. Balance due at the studio after confirmation."}{" "}
              Secured by Paystack.
            </p>
          </div>
        ) : null}

        {error ? (
          <p
            role="alert"
            className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={pending || paying}
          className={`${ui.btnPrimary} group mt-7 w-full gap-3`}
        >
          {pending || paying ? (
            <>
              <Spinner className="h-4 w-4 text-white" label="Processing" />
              <span>{paying ? "Opening Paystack…" : "Saving…"}</span>
            </>
          ) : step < steps.length - 1 ? (
            <>
              <span>Continue</span>
              <span className={ui.ctaArrowCircle} aria-hidden>
                →
              </span>
            </>
          ) : (
            <>
              <span>Pay {formatNairaLabel(depositNaira)} deposit</span>
              <span className={ui.ctaArrowCircle} aria-hidden>
                →
              </span>
            </>
          )}
        </button>
      </form>
    </div>
  );
}
