"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import { AlertCircle, Lock, ShieldCheck, X } from "lucide-react";
import {
  getServerProjects,
  getStoredProjects,
  subscribePortalStore,
} from "@/lib/adminStore";

interface DonationModalProps {
  open: boolean;
  onClose: () => void;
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
    const map = raw
      ? (JSON.parse(raw) as Record<string, { name: string; email: string }>)
      : {};
    map[key] = { name: name.trim(), email: email.trim() };
    window.localStorage.setItem(DONOR_PROFILES_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage errors
  }
}

function readLocalDonorProfile(
  phone: string
): { name: string; email: string } | null {
  if (typeof window === "undefined") return null;
  const key = normalizePhoneKey(phone);
  if (key.length < 10) return null;
  try {
    const raw = window.localStorage.getItem(DONOR_PROFILES_STORAGE_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<
      string,
      { name: string; email: string }
    >;
    return map[key] ?? null;
  } catch {
    return null;
  }
}

export function DonationModal({
  open,
  onClose,
  selectedProjectId,
  onProjectChange,
}: DonationModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();
  const projectSelectId = useId();
  const amountInputId = useId();
  const phoneInputId = useId();
  const nameInputId = useId();
  const emailInputId = useId();
  const dedicationInputId = useId();

  const [frequency, setFrequency] = useState<"once" | "monthly">("once");
  const [amount, setAmount] = useState<string>("25000");
  const [donorPhone, setDonorPhone] = useState<string>("");
  const [donorName, setDonorName] = useState<string>("");
  const [donorEmail, setDonorEmail] = useState<string>("");
  const [donorAutoFilled, setDonorAutoFilled] = useState<boolean>(false);
  const [dedication, setDedication] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const fallbackProjects = useSyncExternalStore(
    subscribePortalStore,
    getStoredProjects,
    getServerProjects
  );
  const [apiProjects, setApiProjects] = useState<
    { id: string; title: string }[] | null
  >(null);

  useEffect(() => {
    if (!open || apiProjects) return;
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
        // Retain fallback projects
      }
    }
    void loadProjects();
    return () => {
      active = false;
    };
  }, [open, apiProjects]);

  const projects = apiProjects ?? fallbackProjects;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Fallback light-dismiss for browsers without `closedby` (e.g. Safari)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) return;

    const outside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    let pressedOutside = false;
    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = outside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && outside(e)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener("pointerdown", onPointerDown);
    dialog.addEventListener("pointerup", onPointerUp);
    return () => {
      dialog.removeEventListener("pointerdown", onPointerDown);
      dialog.removeEventListener("pointerup", onPointerUp);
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

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError(null);
    if (!e.currentTarget.checkValidity()) {
      e.currentTarget.reportValidity();
      return;
    }

    const selectedProject =
      projects.find((p) => p.id === selectedProjectId) ?? projects[0];
    const projectTitle =
      selectedProject?.title ?? "General Apostolic & Emergency Relief Fund";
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
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={() => {
        if (dialogRef.current) {
          dialogRef.current.returnValue = "";
        }
        onClose();
      }}
      {...({ closedby: "any" } as Record<string, string>)}
      className="ddl-donation-dialog m-auto w-[min(94vw,640px)] max-h-[90svh] rounded-2xl border border-white/15 bg-[#18191B] p-0 text-white shadow-2xl"
    >
      <div className="p-6 sm:p-8 space-y-5">
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#2DB5E8]">
              Daughters of Divine Love
            </p>
            <h1
              id={titleId}
              className="mt-1 text-xl sm:text-2xl font-bold tracking-tight text-white"
            >
              Make a Donation
            </h1>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close donation dialog"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white/80 hover:bg-white/15 hover:text-white transition-colors"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Giving Frequency */}
          <fieldset className="space-y-2">
            <legend className="text-xs font-semibold uppercase tracking-wider text-white/75">
              Giving Frequency
            </legend>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                aria-pressed={frequency === "once"}
                onClick={() => setFrequency("once")}
                className={`min-h-[42px] rounded-xl border px-4 py-2 text-sm font-semibold transition-colors ${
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
                className={`min-h-[42px] rounded-xl border px-4 py-2 text-sm font-semibold transition-colors ${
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
          <div className="space-y-1.5">
            <label
              htmlFor={projectSelectId}
              className="block text-sm font-medium text-white"
            >
              Designated Project or Ministry
            </label>
            <select
              id={projectSelectId}
              name="project"
              value={selectedProjectId}
              onChange={(e) => onProjectChange(e.target.value)}
              className="w-full min-h-[46px] rounded-xl border border-white/15 bg-[#111214] px-3.5 py-2 text-sm text-white focus:border-[#93C5FD] focus:outline-none"
            >
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.title}
                </option>
              ))}
            </select>
          </div>

          {/* Preset Amounts */}
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-white">
              Select Amount (NGN)
            </legend>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {NGN_PRESETS.map((preset) => {
                const isSelected = Number(amount) === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setAmount(String(preset))}
                    className={`min-h-[42px] rounded-xl border px-2 py-2 text-xs sm:text-sm font-semibold transition-colors ${
                      isSelected
                        ? "border-[#2DB5E8] bg-[#2DB5E8] text-white"
                        : "border-white/15 bg-white/5 text-white/85 hover:border-white/35"
                    }`}
                  >
                    ₦{preset.toLocaleString()}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* Custom Amount */}
          <div className="space-y-1.5">
            <label
              htmlFor={amountInputId}
              className="block text-sm font-medium text-white"
            >
              Or Enter Custom Amount (₦)
            </label>
            <input
              id={amountInputId}
              name="amount"
              type="text"
              inputMode="numeric"
              required
              pattern="[0-9]+([.,][0-9]{1,2})?"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full min-h-[46px] rounded-xl border border-white/20 bg-white/5 px-3.5 py-2 text-base text-white focus:border-[#93C5FD] focus:outline-none"
            />
          </div>

          {/* Phone Number First */}
          <div className="space-y-1.5">
            <label
              htmlFor={phoneInputId}
              className="block text-sm font-medium text-white"
            >
              WhatsApp / Phone Number{" "}
              <span className="text-xs font-normal text-white/65">
                (Optional — auto-fills your details if you&apos;ve donated before)
              </span>
            </label>
            <input
              id={phoneInputId}
              name="donorPhone"
              type="tel"
              autoComplete="tel"
              autoFocus
              value={donorPhone}
              onChange={(e) => handleDonorPhoneChange(e.target.value)}
              placeholder="+234 803 000 0000"
              className="w-full min-h-[46px] rounded-xl border border-white/20 bg-white/5 px-3.5 py-2 text-base text-white placeholder:text-white/45 focus:border-[#93C5FD] focus:outline-none"
            />
            {donorAutoFilled && (
              <p className="text-xs text-[#93C5FD]">
                Welcome back — your name and email were filled from your previous donation.
              </p>
            )}
          </div>

          {/* Name & Email */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor={nameInputId}
                className="block text-sm font-medium text-white"
              >
                Full Name <span className="text-[#93C5FD]">*</span>
              </label>
              <input
                id={nameInputId}
                name="donorName"
                type="text"
                required
                autoComplete="name"
                value={donorName}
                onChange={(e) => setDonorName(e.target.value)}
                placeholder="Your full name"
                className="w-full min-h-[46px] rounded-xl border border-white/20 bg-white/5 px-3.5 py-2 text-base text-white placeholder:text-white/45 focus:border-[#93C5FD] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor={emailInputId}
                className="block text-sm font-medium text-white"
              >
                Email Address <span className="text-[#93C5FD]">*</span>
              </label>
              <input
                id={emailInputId}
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
                className="w-full min-h-[46px] rounded-xl border border-white/20 bg-white/5 px-3.5 py-2 text-base text-white placeholder:text-white/45 focus:border-[#93C5FD] focus:outline-none"
              />
            </div>
          </div>

          {/* Dedication */}
          <div className="space-y-1.5">
            <label
              htmlFor={dedicationInputId}
              className="block text-sm font-medium text-white"
            >
              Prayer Intention or Dedication{" "}
              <span className="text-xs font-normal text-white/65">
                (Optional)
              </span>
            </label>
            <input
              id={dedicationInputId}
              name="dedication"
              type="text"
              value={dedication}
              onChange={(e) => setDedication(e.target.value)}
              placeholder="In thanksgiving, or in memory of a loved one"
              className="w-full min-h-[46px] rounded-xl border border-white/20 bg-white/5 px-3.5 py-2 text-sm text-white placeholder:text-white/45 focus:border-[#93C5FD] focus:outline-none"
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
            className="inline-flex w-full min-h-[50px] items-center justify-center gap-2 rounded-full bg-[#2DB5E8] px-6 py-3 text-sm sm:text-base font-semibold text-white transition-colors hover:bg-[#1B9ED0] disabled:opacity-60"
          >
            <Lock className="h-4 w-4" aria-hidden="true" />
            <span>
              {submitting
                ? "Connecting to Paystack..."
                : `Donate ₦${(Number(amount) || 0).toLocaleString()} via Paystack`}
            </span>
          </button>

          <p className="flex items-center justify-center gap-1.5 text-center text-xs text-white/65">
            <ShieldCheck className="h-3.5 w-3.5 text-[#2DB5E8]" aria-hidden="true" />
            <span>
              Secured by Paystack • Cards, Bank Transfer, USSD &amp; OPay
            </span>
          </p>
        </form>
      </div>
    </dialog>
  );
}
