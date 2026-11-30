import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy Policy | Daughters of Divine Love",
  description:
    "Privacy Policy for the Daughters of Divine Love (DDL) Congregation & Development Office, Nigeria donation and ministry portal.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[#F7F7F4] text-[#111214]">
      <header className="border-b border-[#E5E7EB] bg-[#FFFFFF]">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-5 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#004080] hover:text-[#2DB5E8] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Website</span>
          </Link>
          <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#525866]">
            DDL Development Office
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <article className="rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] p-6 sm:p-10 space-y-8">
          <div className="border-b border-[#E5E7EB] pb-6 space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#F4F7FA] border border-[#DCE3EC] px-3 py-1 text-xs font-semibold text-[#004080]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#2DB5E8]" aria-hidden="true" />
              <span>Privacy &amp; Data Protection</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111214]">
              Privacy Policy
            </h1>
            <p className="text-sm text-[#525866]">
              Effective Date: November 2026 · Daughters of Divine Love
              Congregation &amp; Development Office, Nigeria
            </p>
          </div>

          <section className="space-y-2.5">
            <h2 className="text-lg font-bold text-[#002B5C]">
              1. Who We Are
            </h2>
            <p className="text-sm leading-relaxed text-[#334155]">
              This portal is operated by the{" "}
              <strong>
                Daughters of Divine Love Congregation — Development Office,
                Nigeria
              </strong>{" "}
              (P.O. Box 546, Abakpa, Enugu, Enugu State, Nigeria). We respect
              your privacy and are committed to protecting personal information
              shared with us in line with applicable data protection standards,
              including the Nigeria Data Protection Act (NDPA).
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-lg font-bold text-[#002B5C]">
              2. Information We Collect
            </h2>
            <ul className="list-disc pl-5 space-y-2 text-sm leading-relaxed text-[#334155]">
              <li>
                <strong>Donation Details:</strong> When you make a one-time gift
                or become a Monthly Partner, we collect your WhatsApp/phone
                number, full name, email address, designated project or
                ministry, donation amount, and giving frequency.
              </li>
              <li>
                <strong>Contact Inquiries:</strong> When you use our contact
                form, we collect your name, email address, optional phone
                number, inquiry topic, and message.
              </li>
              <li>
                <strong>Returning-Donor Convenience:</strong> If you have
                completed a verified donation before, entering your phone number
                looks up your saved name and email (locally in your browser and
                against verified donation records) so you do not have to retype
                them.
              </li>
              <li>
                <strong>Security &amp; Technical Logs:</strong> We process IP
                addresses strictly for rate-limiting and abuse prevention, along
                with server error logs to keep payments reliable. We do not use
                third-party advertising trackers.
              </li>
            </ul>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-lg font-bold text-[#002B5C]">
              3. Payment Card &amp; Bank Security
            </h2>
            <p className="text-sm leading-relaxed text-[#334155]">
              All online donations (card, bank transfer, USSD, and OPay) are
              processed directly by <strong>Paystack</strong>. Your debit/credit
              card numbers, CVV, and bank PINs are never sent to or stored on
              our servers. We only store your transaction reference, payment
              channel, amount, and verification status.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-lg font-bold text-[#002B5C]">
              4. How We Use &amp; Share Information
            </h2>
            <ul className="list-disc pl-5 space-y-2 text-sm leading-relaxed text-[#334155]">
              <li>
                To verify and record your contribution in our Development Office
                ledger and credit the project you selected.
              </li>
              <li>
                To send official donation receipts and acknowledgments via email
                (Resend) and/or WhatsApp.
              </li>
              <li>
                To respond to your questions, prayer requests, or partnership
                inquiries.
              </li>
              <li>
                <strong>Public Ticker Privacy:</strong> Recent verified gifts
                displayed on our public homepage show only a masked phone
                identifier (such as <code>+2348*****12</code>) and never expose
                your full name, email, or phone number publicly.
              </li>
              <li>
                We do <strong>not</strong> sell, rent, or trade donor data to
                third parties. Infrastructure providers (Paystack, Neon
                PostgreSQL, Vercel, and Resend) process data solely to operate
                this portal securely.
              </li>
            </ul>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-lg font-bold text-[#002B5C]">
              5. Cookies
            </h2>
            <p className="text-sm leading-relaxed text-[#334155]">
              Public visitors are not tracked with marketing or analytics
              cookies. An encrypted HTTP-only session cookie (
              <code>ddl_admin_session</code>) is used strictly for authorized
              Development Office staff signing in to the Admin Portal.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-lg font-bold text-[#002B5C]">
              6. Monthly Partner Subscriptions &amp; Your Rights
            </h2>
            <p className="text-sm leading-relaxed text-[#334155]">
              Monthly Partner donors can cancel or update their recurring card
              authorization at any time using the{" "}
              <strong>Manage Subscription</strong> link in their Paystack
              receipt email, or by contacting our Development Office. You may
              also request access to, correction of, or deletion of your
              personal contact information (subject to statutory financial
              recordkeeping requirements).
            </p>
          </section>

          <section className="rounded-xl border border-[#E5E7EB] bg-[#F7F7F4] p-5 space-y-1.5">
            <h2 className="text-base font-bold text-[#111214]">
              Contact Our Development Office
            </h2>
            <p className="text-sm text-[#334155]">
              For privacy questions, receipt requests, or subscription
              assistance, please contact:
            </p>
            <p className="text-sm font-medium text-[#004080]">
              Daughters of Divine Love Development Office · P.O. Box 546,
              Abakpa, Enugu, Nigeria
            </p>
            <p className="text-sm text-[#334155]">
              Email:{" "}
              <a
                href="mailto:ddldevoff@gmail.com"
                className="font-semibold text-[#004080] hover:underline"
              >
                ddldevoff@gmail.com
              </a>{" "}
              · Phone: 08037717508, 08104629455
            </p>
          </section>
        </article>
      </main>
    </div>
  );
}
