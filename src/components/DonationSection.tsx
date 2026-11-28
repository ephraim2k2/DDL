"use client";

import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import Image from "next/image";
import {
  addDonationRecord,
  getServerProjects,
  getStoredProjects,
  subscribePortalStore,
} from "@/lib/adminStore";
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Loader2,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
} from "lucide-react";

interface DonationSectionProps {
  selectedProjectId: string;
  onProjectChange: (projectId: string) => void;
}

const NGN_PRESETS = [5000, 10000, 25000, 50000, 100000];
const DONOR_PROFILES_STORAGE_KEY = "ddl_donor_profiles_v1";

function normalizePhoneKey(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("234") && digits.length >= 13) {
    return digits.slice(3);
  }
  if (digits.startsWith("0") && digits.length === 11) {
    return digits.slice(1);
  }
  return digits;
}

function saveLocalDonorProfile(phone: string, name: string, email: string) {
  if (typeof window === "undefined") return;
  const key = normalizePhoneKey(phone);
  if (key.length < 10 || !name.trim() || !email.trim()) return;
  try {
    const raw = window.localStorage.getItem(DONOR_PROFILES_STORAGE_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, { name: string; email: string }>) : {};
    map[key] = { name: name.trim(), email: email.trim() };
    window.localStorage.setItem(DONOR_PROFILES_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

function readLocalDonorProfile(phone: string): { name: string; email: string } | null {
  if (typeof window === "undefined") return null;
  const key = normalizePhoneKey(phone);
  if (key.length < 10) return null;
  try {
    const raw = window.localStorage.getItem(DONOR_PROFILES_STORAGE_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, { name: string; email: string }>;
    return map[key] ?? null;
  } catch {
    return null;
  }
}

export function DonationSection({
  selectedProjectId,
  onProjectChange,
}: DonationSectionProps) {
  const [frequency, setFrequency] = useState<"once" | "monthly">("once");
  const [amount, setAmount] = useState<string>("25000");
  const [donorName, setDonorName] = useState<string>("");
  const [donorEmail, setDonorEmail] = useState<string>("");
  const [donorPhone, setDonorPhone] = useState<string>("");
  const [donorAutoFilled, setDonorAutoFilled] = useState<boolean>(false);
  const [dedication, setDedication] = useState<string>("");
  const fallbackProjects = useSyncExternalStore(
    subscribePortalStore,
    getStoredProjects,
    getServerProjects
  );
  const [apiProjects, setApiProjects] = useState<{ id: string; title: string }[] | null>(null);

  useEffect(() => {
    let active = true;
    async function loadProjects() {
      try {
        const res = await fetch("/api/projects?publishedOnly=true");
        if (!res.ok || !active) return;
        const data = (await res.json()) as {
          projects?: { id: string; title: string }[];
        };
        if (data.projects && active) {
          setApiProjects(data.projects);
        }
      } catch {
        // Retain fallback projects on network error
      }
    }
    loadProjects();
    return () => {
      active = false;
    };
  }, []);

  const handleDonorPhoneChange = (nextPhone: string) => {
    setDonorPhone(nextPhone);
    const key = normalizePhoneKey(nextPhone);
    if (key.length < 10) {
      setDonorAutoFilled(false);
      return;
    }

    const localMatch = readLocalDonorProfile(nextPhone);
    if (localMatch) {
      setDonorName((prev) => prev || localMatch.name);
      setDonorEmail((prev) => prev || localMatch.email);
      setDonorAutoFilled(true);
    } else {
      setDonorAutoFilled(false);
    }
  };

  useEffect(() => {
    const key = normalizePhoneKey(donorPhone);
    if (key.length < 10 || readLocalDonorProfile(donorPhone)) {
      return;
    }

    let active = true;
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/donations/lookup?phone=${encodeURIComponent(donorPhone.trim())}`
        );
        if (!res.ok || !active) return;
        const data = (await res.json()) as {
          found?: boolean;
          donorName?: string;
          donorEmail?: string;
        };
        if (active && data.found && data.donorName && data.donorEmail) {
          setDonorName((prev) => prev || data.donorName || "");
          setDonorEmail((prev) => prev || data.donorEmail || "");
          setDonorAutoFilled(true);
          saveLocalDonorProfile(donorPhone, data.donorName, data.donorEmail);
        }
      } catch {
        // Ignore lookup failures
      }
    }, 350);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [donorPhone]);

  const projects = apiProjects ?? fallbackProjects;
  const [submitting, setSubmitting] = useState(false);
  const [verifyingPayment, setVerifyingPayment] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<{
    refId: string;
    formattedAmount: string;
    channel: string;
    projectTitle: string;
    donorName: string;
    donorEmail: string;
  } | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const reference =
      params.get("payment_ref") || params.get("reference") || params.get("trxref");
    if (!reference) return;

    const cleanUrl = `${window.location.pathname}${window.location.hash || "#donate"}`;
    window.history.replaceState({}, "", cleanUrl);

    let active = true;
    async function verifyReturnedPayment(ref: string) {
      setVerifyingPayment(true);
      setSubmitError(null);
      try {
        const res = await fetch(
          `/api/donations/verify?reference=${encodeURIComponent(ref)}`
        );
        const data = (await res.json()) as {
          verified?: boolean;
          error?: string;
          donation?: {
            id: string;
            amount: number;
            channel: string;
            projectTitle: string;
            donorName: string;
            donorEmail: string;
          };
        };

        if (!active) return;
        if (!res.ok || !data.verified || !data.donation) {
          setSubmitError(
            data.error ||
              "We could not verify your payment yet. If you were debited, please contact our Development Office with your reference."
          );
          return;
        }

        const formattedAmount = `₦${data.donation.amount.toLocaleString()}`;
        addDonationRecord({
          id: `${Date.now()}`,
          refId: data.donation.id,
          donorName: data.donation.donorName,
          donorEmail: data.donation.donorEmail,
          amount: formattedAmount,
          currency: "NGN",
          frequency: "One-Time Gift",
          projectTitle: data.donation.projectTitle,
          status: "Confirmed",
          createdAt: new Date().toLocaleDateString("en-GB", {
            day: "numeric",
            month: "short",
            year: "numeric",
          }),
        });

        setConfirmation({
          refId: data.donation.id,
          formattedAmount,
          channel: data.donation.channel,
          projectTitle: data.donation.projectTitle,
          donorName: data.donation.donorName,
          donorEmail: data.donation.donorEmail,
        });
      } catch {
        if (active) {
          setSubmitError(
            "Network error while verifying your payment. Please refresh or contact our Development Office."
          );
        }
      } finally {
        if (active) setVerifyingPayment(false);
      }
    }

    verifyReturnedPayment(reference);
    return () => {
      active = false;
    };
  }, []);

  const presets = NGN_PRESETS;
  const currencySymbol = "₦";

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError(null);
    const form = e.currentTarget;
    if (!form.checkValidity()) {
      const firstInvalid = form.querySelector<HTMLElement>(":invalid");
      firstInvalid?.focus();
      return;
    }

    const projectTitle =
      projects.find((p) => p.id === selectedProjectId)?.title ??
      "General Apostolic & Emergency Relief Fund";
    const numericAmount = Number(amount.replace(/[^0-9.]/g, "")) || 0;

    setSubmitting(true);
    try {
      const res = await fetch("/api/donations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          donorName,
          donorEmail,
          donorPhone: donorPhone.trim() || undefined,
          projectTitle,
          frequency,
          dedication: dedication.trim() || undefined,
          amount: numericAmount,
        }),
      });
      const data = (await res.json()) as {
        authorizationUrl?: string;
        error?: string;
      };

      if (!res.ok || !data.authorizationUrl) {
        setSubmitError(
          data.error || "Unable to start secure checkout. Please try again."
        );
        setSubmitting(false);
        return;
      }

      if (donorPhone.trim()) {
        saveLocalDonorProfile(donorPhone, donorName, donorEmail);
      }
      window.location.assign(data.authorizationUrl);
    } catch {
      setSubmitError(
        "Unable to reach the payment server. Please check your connection and try again."
      );
      setSubmitting(false);
    }
  };

  return (
    <section
      id="donate"
      aria-labelledby="donate-heading"
      className="relative overflow-hidden bg-[#111214] text-white py-16 sm:py-20"
    >
      <Image
        src="/images/ddl-hero-children.jpg"
        alt="Daughters of Divine Love Sisters serving warm meals to young children"
        fill
        sizes="100vw"
        className="object-cover object-center opacity-35"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#111214]/85 via-[#111214]/75 to-[#002B5C]/85"
      />

      <div
        data-gsap="reveal"
        className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
      >
        <div className="mx-auto max-w-2xl text-center space-y-2 mb-12">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#2DB5E8]">
            Partner With Our Mission
          </p>
          <h2
            id="donate-heading"
            className="text-3xl sm:text-4xl font-bold tracking-tight text-white"
          >
            Support Our Apostolic Works in Nigeria &amp; Beyond
          </h2>
          <p className="text-sm sm:text-base leading-relaxed text-white/75">
            Select a ministry, choose your donation amount, and complete your
            gift securely online.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
          {/* Left Column: Practical Gift Builder */}
          <div className="lg:col-span-7 rounded-2xl border border-white/15 bg-[#18191B]/95 backdrop-blur-sm p-6 sm:p-8">
            {verifyingPayment ? (
              <div
                role="status"
                aria-live="polite"
                className="flex flex-col items-center justify-center py-14 text-center space-y-3"
              >
                <Loader2
                  className="h-8 w-8 animate-spin text-[#004080]"
                  aria-hidden="true"
                />
                <p className="text-base font-semibold text-white">
                  Verifying your payment...
                </p>
                <p className="text-xs text-white/75 max-w-sm">
                  Confirming your transaction so your donation is officially
                  recorded.
                </p>
              </div>
            ) : confirmation ? (
              <div
                role="status"
                aria-live="polite"
                className="space-y-6 py-2"
              >
                <div className="flex items-start gap-3">
                  <CheckCircle2
                    className="h-7 w-7 shrink-0 text-[#8CC63F] mt-0.5"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#8CC63F]">
                      Payment Verified
                    </p>
                    <h3 className="mt-1 font-serif text-2xl font-semibold text-white">
                      Thank you, {confirmation.donorName}
                    </h3>
                  </div>
                </div>

                <dl className="divide-y divide-white/10 rounded-xl border border-white/10 bg-[#111214] px-5 py-2 text-sm">
                  <div className="py-3 flex justify-between gap-4">
                    <dt className="text-white/70">Reference</dt>
                    <dd className="font-mono font-semibold text-white">
                      {confirmation.refId}
                    </dd>
                  </div>
                  <div className="py-3 flex justify-between gap-4">
                    <dt className="text-white/70">Verified Amount</dt>
                    <dd className="font-semibold text-white">
                      {confirmation.formattedAmount} ({confirmation.channel})
                    </dd>
                  </div>
                  <div className="py-3 flex justify-between gap-4">
                    <dt className="text-white/70">Designated Project</dt>
                    <dd className="text-right font-medium text-white max-w-xs">
                      {confirmation.projectTitle}
                    </dd>
                  </div>
                  <div className="py-3 flex justify-between gap-4">
                    <dt className="text-white/70">Receipt Email</dt>
                    <dd className="font-medium text-white">
                      {confirmation.donorEmail}
                    </dd>
                  </div>
                </dl>

                <p className="text-xs sm:text-sm leading-relaxed text-white/80">
                  Your payment has been confirmed and recorded in the
                  Development Office ledger under reference{" "}
                  <strong className="text-white">{confirmation.refId}</strong>.
                </p>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => setConfirmation(null)}
                    className="inline-flex items-center justify-center rounded-full bg-[#2DB5E8] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1B9ED0]"
                  >
                    Make Another Donation
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                aria-labelledby="giving-form-title"
                className="space-y-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/15 pb-5">
                  <h3
                    id="giving-form-title"
                    className="text-2xl font-medium tracking-tight text-white"
                  >
                    Make a Donation
                  </h3>
                  <span className="rounded-full border border-white/20 bg-white/5 px-3.5 py-1 text-xs font-semibold text-white/90">
                    NGN ₦
                  </span>
                </div>

                {/* Frequency Toggle */}
                <fieldset className="space-y-2">
                  <legend className="text-xs font-semibold uppercase tracking-wider text-white/75">
                    Giving Frequency
                  </legend>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      aria-pressed={frequency === "once"}
                      onClick={() => setFrequency("once")}
                      className={`min-h-[44px] rounded-xl border px-4 py-2 text-sm font-semibold transition-colors ${
                        frequency === "once"
                          ? "border-[#2DB5E8] bg-[#2DB5E8] text-white"
                          : "border-white/15 bg-white/5 text-white/75 hover:border-white/35"
                      }`}
                    >
                      One-Time Gift
                    </button>
                    <button
                      type="button"
                      aria-pressed={frequency === "monthly"}
                      onClick={() => setFrequency("monthly")}
                      className={`min-h-[44px] rounded-xl border px-4 py-2 text-sm font-semibold transition-colors ${
                        frequency === "monthly"
                          ? "border-[#2DB5E8] bg-[#2DB5E8] text-white"
                          : "border-white/15 bg-white/5 text-white/75 hover:border-white/35"
                      }`}
                    >
                      Monthly Partner
                    </button>
                  </div>
                </fieldset>

                {/* Project Selector */}
                <div className="space-y-2">
                  <label
                    htmlFor="donation-project"
                    className="block text-sm font-medium text-white"
                  >
                    Designated Project or Ministry
                  </label>
                  <select
                    id="donation-project"
                    name="project"
                    value={selectedProjectId}
                    onChange={(e) => onProjectChange(e.target.value)}
                    className="w-full min-h-[48px] rounded-xl border border-white/15 bg-[#111214] px-3.5 py-2.5 text-sm text-white focus:border-[#004080] focus:outline-none"
                  >
                    {projects.map((project) => (
                      <option key={project.id} value={project.id}>
                        {project.title}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Preset Amount Buttons */}
                <fieldset className="space-y-2.5">
                  <legend className="text-sm font-medium text-white">
                    Select Gift Amount (NGN)
                  </legend>
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                    {presets.map((preset) => {
                      const isSelected = amount === String(preset);
                      return (
                        <button
                          key={preset}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => setAmount(String(preset))}
                          className={`min-h-[48px] rounded-xl border px-2 py-2 text-sm font-semibold transition-colors ${
                            isSelected
                              ? "border-[#2DB5E8] bg-[#2DB5E8] text-white"
                              : "border-white/15 bg-white/5 text-white/85 hover:border-white/35"
                          }`}
                        >
                          {currencySymbol}
                          {preset.toLocaleString()}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                {/* Custom Amount */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="custom-amount"
                    className="block text-sm font-medium text-white"
                  >
                    Or Enter Custom Amount ({currencySymbol})
                  </label>
                  <input
                    id="custom-amount"
                    name="amount"
                    type="text"
                    inputMode="numeric"
                    required
                    pattern="[0-9]+([.,][0-9]{1,2})?"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="ddl-input w-full min-h-[48px] rounded-xl border border-white/20 bg-white/5 px-3.5 py-2.5 text-base text-white focus:border-[#93C5FD] focus:outline-none"
                  />
                  <div className="ddl-error-msg hidden items-center gap-1.5 text-xs font-medium text-[#FFB4A2] pt-1">
                    <AlertCircle
                      className="h-3.5 w-3.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>Please enter a valid numeric donation amount.</span>
                  </div>
                </div>

                {/* WhatsApp / Phone Number (First — auto-fills returning donors) */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="donor-phone"
                    className="block text-sm font-medium text-white"
                  >
                    WhatsApp / Phone Number{" "}
                    <span aria-hidden="true" className="text-[#93C5FD]">
                      *
                    </span>
                  </label>
                  <input
                    id="donor-phone"
                    name="donorPhone"
                    type="tel"
                    required
                    minLength={10}
                    autoComplete="tel"
                    value={donorPhone}
                    onChange={(e) => handleDonorPhoneChange(e.target.value)}
                    placeholder="+234 803 000 0000"
                    className="ddl-input w-full min-h-[48px] rounded-xl border border-white/20 bg-white/5 px-3.5 py-2.5 text-base text-white placeholder:text-white/45 focus:border-[#93C5FD] focus:outline-none"
                  />
                  {donorAutoFilled && (
                    <p className="text-xs text-[#93C5FD]">
                      Welcome back — your name and email were filled from your previous donation.
                    </p>
                  )}
                </div>

                {/* Donor Name & Email */}
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="donor-name"
                      className="block text-sm font-medium text-white"
                    >
                      Full Name{" "}
                      <span aria-hidden="true" className="text-[#93C5FD]">
                        *
                      </span>
                    </label>
                    <input
                      id="donor-name"
                      name="donorName"
                      type="text"
                      required
                      autoComplete="name"
                      value={donorName}
                      onChange={(e) => setDonorName(e.target.value)}
                      placeholder="Your full name"
                      className="ddl-input w-full min-h-[48px] rounded-xl border border-white/20 bg-white/5 px-3.5 py-2.5 text-base text-white placeholder:text-white/45 focus:border-[#93C5FD] focus:outline-none"
                    />
                    <div className="ddl-error-msg hidden items-center gap-1.5 text-xs font-medium text-[#FFB4A2] pt-1">
                      <AlertCircle
                        className="h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>Please enter your full name.</span>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="donor-email"
                      className="block text-sm font-medium text-white"
                    >
                      Email Address{" "}
                      <span aria-hidden="true" className="text-[#93C5FD]">
                        *
                      </span>
                    </label>
                    <input
                      id="donor-email"
                      name="donorEmail"
                      type="email"
                      required
                      autoComplete="email"
                      autoCorrect="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      value={donorEmail}
                      onChange={(e) => setDonorEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="ddl-input w-full min-h-[48px] rounded-xl border border-white/20 bg-white/5 px-3.5 py-2.5 text-base text-white placeholder:text-white/45 focus:border-[#93C5FD] focus:outline-none"
                    />
                    <div className="ddl-error-msg hidden items-center gap-1.5 text-xs font-medium text-[#FFB4A2] pt-1">
                      <AlertCircle
                        className="h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>
                        Enter an email address in the format you@example.com.
                      </span>
                    </div>
                  </div>
                </div>

                {/* Optional Prayer Intention / Dedication */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="donor-dedication"
                    className="block text-sm font-medium text-white"
                  >
                    Prayer Intention or Dedication{" "}
                    <span className="text-xs font-normal text-white/65">
                      (Optional)
                    </span>
                  </label>
                  <input
                    id="donor-dedication"
                    name="dedication"
                    type="text"
                    value={dedication}
                    onChange={(e) => setDedication(e.target.value)}
                    placeholder="In thanksgiving, or in memory of a loved one"
                    className="w-full min-h-[48px] rounded-xl border border-white/20 bg-white/5 px-3.5 py-2.5 text-sm text-white placeholder:text-white/45 focus:border-[#93C5FD] focus:outline-none"
                  />
                </div>

                {submitError && (
                  <div
                    role="alert"
                    aria-live="polite"
                    className="flex items-start gap-2 rounded-xl border border-[#FFB4A2]/40 bg-[#4A1C12]/60 px-4 py-3 text-xs sm:text-sm text-[#FFD6CC]"
                  >
                    <AlertCircle
                      className="h-4 w-4 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{submitError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex w-full min-h-[52px] items-center justify-center gap-2 rounded-full bg-[#2DB5E8] px-6 py-3.5 text-sm sm:text-base font-semibold text-white transition-colors hover:bg-[#1B9ED0] disabled:opacity-60"
                >
                  {submitting ? (
                    <Loader2
                      className="h-5 w-5 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                  )}
                  <span>
                    {submitting
                      ? "Connecting to secure checkout..."
                      : `Donate ${currencySymbol}${(
                          Number(amount.replace(/[^0-9.]/g, "")) || 0
                        ).toLocaleString()}`}
                  </span>
                </button>
              </form>
            )}
          </div>

          {/* Right Column: Practical Giving Guidance & Institutional Support */}
          <div className="lg:col-span-5 space-y-5">
            <div className="rounded-2xl border border-[#DCE3EC] bg-[#FFFFFF] p-6 sm:p-7 space-y-5 text-[#0F172A]">
              <h3 className="font-serif text-xl font-semibold text-[#0F172A]">
                Secure Online Giving
              </h3>

              <div className="space-y-4 text-sm text-[#475569]">
                <div className="flex items-start gap-3">
                  <Lock
                    className="h-4 w-4 shrink-0 text-[#004080] mt-1"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-semibold text-[#0F172A]">
                      Card, Instant Transfer &amp; USSD
                    </p>
                    <p className="mt-0.5 text-xs sm:text-sm leading-relaxed">
                      All online donations are processed through an encrypted,
                      PCI-DSS compliant checkout so card details never touch our
                      servers.
                    </p>
                  </div>
                </div>

                <div className="border-t border-[#E5E7EB] pt-4 flex items-start gap-3">
                  <FileText
                    className="h-4 w-4 shrink-0 text-[#2DB5E8] mt-1"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-semibold text-[#0F172A]">
                      Automatic Verification &amp; Audit Trail
                    </p>
                    <p className="mt-0.5 text-xs sm:text-sm leading-relaxed">
                      Every transaction is verified server-side before being
                      marked Verified in our Development Office ledger.
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[#DCE3EC] bg-[#F4F7FA] p-4 space-y-2.5 text-xs sm:text-sm">
                <p className="font-semibold text-[#0F172A]">
                  Development Office Secretariat
                </p>
                <div className="flex items-center gap-2 text-[#475569]">
                  <Mail
                    className="h-4 w-4 shrink-0 text-[#004080]"
                    aria-hidden="true"
                  />
                  <a
                    href="mailto:ddldevoff@gmail.com"
                    className="hover:text-[#004080] transition-colors"
                  >
                    ddldevoff@gmail.com
                  </a>
                </div>
                <div className="flex items-center gap-2 text-[#475569]">
                  <Phone
                    className="h-4 w-4 shrink-0 text-[#004080]"
                    aria-hidden="true"
                  />
                  <span>
                    <a
                      href="tel:08037717508"
                      className="hover:text-[#004080] transition-colors"
                    >
                      08037717508
                    </a>
                    ,{" "}
                    <a
                      href="tel:08104629455"
                      className="hover:text-[#004080] transition-colors"
                    >
                      08104629455
                    </a>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
