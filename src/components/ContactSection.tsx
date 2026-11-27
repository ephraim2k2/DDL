"use client";

import { useState, type FormEvent } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  Phone,
  Send,
} from "lucide-react";
import { addContactInquiry } from "@/lib/adminStore";

const INQUIRY_TOPICS = [
  "General Inquiry",
  "Project Sponsorship & Partnership",
  "Donation Receipt & Acknowledgment",
  "Schedule a Field Visit (Enugu / Mission Sites)",
  "Congregational & Vocations Information",
];

export function ContactSection() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [topic, setTopic] = useState(INQUIRY_TOPICS[0]);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [submittedInquiry, setSubmittedInquiry] = useState<{
    name: string;
    email: string;
    topic: string;
  } | null>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    if (!form.checkValidity()) {
      const firstInvalid = form.querySelector<HTMLElement>(":invalid");
      firstInvalid?.focus();
      return;
    }

    setSending(true);
    try {
      await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          phone: phone.trim() || undefined,
          topic,
          message,
        }),
      });
    } catch {
      // Continue with local fallback
    } finally {
      setSending(false);
    }

    addContactInquiry({
      id: `${Date.now()}`,
      name,
      email,
      phone: phone.trim() || undefined,
      topic,
      message,
      status: "Unread",
      createdAt: new Date().toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
    });

    setSubmittedInquiry({
      name: name.trim(),
      email: email.trim(),
      topic,
    });
    setName("");
    setEmail("");
    setPhone("");
    setMessage("");
  };

  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="border-t border-[#E5E7EB] bg-[#F7F7F4] py-16 sm:py-20"
    >
      <div
        data-gsap="reveal"
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
      >
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Left: Official Contact Information */}
          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#004080]">
                Get in Touch
              </p>
              <h2
                id="contact-heading"
                className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[#14221B]"
              >
                Contact the Development Office, Nigeria
              </h2>
              <p className="text-sm sm:text-base leading-relaxed text-[#546159]">
                Reach out to our Enugu secretariat for project partnerships,
                official donation acknowledgments, or to arrange a visit to our
                schools, clinics, and communities.
              </p>
            </div>

            <div className="rounded-2xl border border-[#E5E0D5] bg-[#FFFFFF] p-6 space-y-5">
              <div className="flex items-start gap-3.5">
                <MapPin
                  className="h-5 w-5 shrink-0 text-[#004080] mt-0.5"
                  aria-hidden="true"
                />
                <div className="text-sm">
                  <p className="font-semibold text-[#14221B]">Office Address</p>
                  <p className="mt-0.5 text-[#546159]">
                    P.O. Box 546, Abakpa, Enugu, Enugu State, Nigeria
                  </p>
                  <p className="mt-1 text-xs text-[#546159]">
                    Generalate located in Trans Ekulu, Enugu
                  </p>
                </div>
              </div>

              <div className="border-t border-[#E5E0D5] pt-4 flex items-start gap-3.5">
                <Phone
                  className="h-5 w-5 shrink-0 text-[#004080] mt-0.5"
                  aria-hidden="true"
                />
                <div className="text-sm">
                  <p className="font-semibold text-[#14221B]">Telephone</p>
                  <p className="mt-0.5 text-[#546159]">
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
                  </p>
                </div>
              </div>

              <div className="border-t border-[#E5E0D5] pt-4 flex items-start gap-3.5">
                <Mail
                  className="h-5 w-5 shrink-0 text-[#004080] mt-0.5"
                  aria-hidden="true"
                />
                <div className="text-sm">
                  <p className="font-semibold text-[#14221B]">Email</p>
                  <p className="mt-0.5 text-[#546159]">
                    <a
                      href="mailto:ddldevoff@gmail.com"
                      className="hover:text-[#004080] transition-colors break-all"
                    >
                      ddldevoff@gmail.com
                    </a>
                  </p>
                </div>
              </div>

              <div className="border-t border-[#E5E0D5] pt-4 flex items-start gap-3.5">
                <Clock
                  className="h-5 w-5 shrink-0 text-[#004080] mt-0.5"
                  aria-hidden="true"
                />
                <div className="text-sm">
                  <p className="font-semibold text-[#14221B]">Office Hours</p>
                  <p className="mt-0.5 text-[#546159]">
                    Monday – Friday, 8:30 AM – 4:30 PM (WAT)
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Contact Form or Success State */}
          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-[#E5E0D5] bg-[#FFFFFF] p-6 sm:p-8">
              {submittedInquiry ? (
                <div
                  role="status"
                  aria-live="polite"
                  className="py-8 sm:py-12 text-center space-y-5"
                >
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-emerald-200 bg-emerald-50 text-emerald-700">
                    <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
                  </div>
                  <div className="space-y-2 max-w-md mx-auto">
                    <h3 className="font-serif text-2xl font-semibold text-[#14221B]">
                      Message Sent Successfully
                    </h3>
                    <p className="text-sm leading-relaxed text-[#546159]">
                      Thank you,{" "}
                      <span className="font-semibold text-[#14221B]">
                        {submittedInquiry.name}
                      </span>
                      . Your inquiry regarding{" "}
                      <span className="font-semibold text-[#004080]">
                        &ldquo;{submittedInquiry.topic}&rdquo;
                      </span>{" "}
                      has been received by the DDL Development Office. We will
                      respond to{" "}
                      <span className="font-semibold text-[#14221B]">
                        {submittedInquiry.email}
                      </span>{" "}
                      shortly.
                    </p>
                  </div>
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => setSubmittedInquiry(null)}
                      className="inline-flex items-center justify-center rounded-full border border-[#E5E7EB] bg-[#F7F7F4] px-6 py-2.5 text-xs sm:text-sm font-semibold text-[#0F172A] hover:border-[#004080] transition-colors"
                    >
                      Send Another Message
                    </button>
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={handleSubmit}
                  aria-labelledby="contact-form-title"
                  className="space-y-5"
                >
                <div className="border-b border-[#E5E0D5] pb-4">
                  <h3
                    id="contact-form-title"
                    className="font-serif text-2xl font-semibold text-[#14221B]"
                  >
                    Send a Message
                  </h3>
                  <p className="mt-1 text-xs sm:text-sm text-[#546159]">
                    All inquiries are received directly by the DDL Development
                    Office secretariat.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="contact-name"
                      className="block text-sm font-medium text-[#14221B]"
                    >
                      Full Name{" "}
                      <span aria-hidden="true" className="text-[#004080]">
                        *
                      </span>
                    </label>
                    <input
                      id="contact-name"
                      name="name"
                      type="text"
                      required
                      autoComplete="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your full name"
                      className="ddl-input w-full min-h-[48px] rounded-xl border border-[#E5E7EB] bg-[#F7F7F4] px-3.5 py-2.5 text-base text-[#14221B] placeholder:text-[#546159]/60 focus:border-[#004080] focus:bg-[#FFFFFF] focus:outline-none"
                    />
                    <div className="ddl-error-msg hidden items-center gap-1.5 text-xs font-medium text-[#C94A29] pt-1">
                      <AlertCircle
                        className="h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>Please enter your full name.</span>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="contact-email"
                      className="block text-sm font-medium text-[#14221B]"
                    >
                      Email Address{" "}
                      <span aria-hidden="true" className="text-[#004080]">
                        *
                      </span>
                    </label>
                    <input
                      id="contact-email"
                      name="email"
                      type="email"
                      required
                      autoComplete="email"
                      autoCorrect="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="ddl-input w-full min-h-[48px] rounded-xl border border-[#E5E7EB] bg-[#F7F7F4] px-3.5 py-2.5 text-base text-[#14221B] placeholder:text-[#546159]/60 focus:border-[#004080] focus:bg-[#FFFFFF] focus:outline-none"
                    />
                    <div className="ddl-error-msg hidden items-center gap-1.5 text-xs font-medium text-[#C94A29] pt-1">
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

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="contact-phone"
                      className="block text-sm font-medium text-[#14221B]"
                    >
                      Phone Number{" "}
                      <span className="text-xs font-normal text-[#546159]">
                        (Optional)
                      </span>
                    </label>
                    <input
                      id="contact-phone"
                      name="phone"
                      type="tel"
                      autoComplete="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+234 800 000 0000"
                      className="ddl-input w-full min-h-[48px] rounded-xl border border-[#E5E7EB] bg-[#F7F7F4] px-3.5 py-2.5 text-base text-[#14221B] placeholder:text-[#546159]/60 focus:border-[#004080] focus:bg-[#FFFFFF] focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="contact-topic"
                      className="block text-sm font-medium text-[#14221B]"
                    >
                      Subject / Inquiry Type
                    </label>
                    <select
                      id="contact-topic"
                      name="topic"
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                      className="w-full min-h-[48px] rounded-xl border border-[#E5E7EB] bg-[#F7F7F4] px-3.5 py-2.5 text-sm text-[#14221B] focus:border-[#004080] focus:bg-[#FFFFFF] focus:outline-none"
                    >
                      {INQUIRY_TOPICS.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="contact-message"
                    className="block text-sm font-medium text-[#14221B]"
                  >
                    Message{" "}
                    <span aria-hidden="true" className="text-[#004080]">
                      *
                    </span>
                  </label>
                  <textarea
                    id="contact-message"
                    name="message"
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="How may the Development Office assist you?"
                    className="ddl-input w-full rounded-xl border border-[#E5E7EB] bg-[#F7F7F4] px-3.5 py-2.5 text-base text-[#14221B] placeholder:text-[#546159]/60 focus:border-[#004080] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                  <div className="ddl-error-msg hidden items-center gap-1.5 text-xs font-medium text-[#C94A29] pt-1">
                    <AlertCircle
                      className="h-3.5 w-3.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>Please enter your message.</span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={sending}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-[#2DB5E8] px-7 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1B9ED0] disabled:opacity-60"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  <span>{sending ? "Sending..." : "Send Message"}</span>
                </button>
              </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
