import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy Policy | Daughters of Divine Love",
  description:
    "Privacy Policy for the Daughters of Divine Love Congregation & Development Office, Nigeria.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#111827]">
      <header className="border-b border-[#E5E7EB] bg-[#FFFFFF]">
        <div className="mx-auto max-w-3xl px-5 sm:px-6 py-5 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#374151] hover:text-[#111827] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to home</span>
          </Link>
          <span className="text-xs text-[#6B7280]">
            Daughters of Divine Love · Nigeria
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-5 sm:px-6 py-12 sm:py-16">
        <header className="border-b border-[#E5E7EB] pb-8 space-y-2">
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#111827]">
            Privacy Policy
          </h1>
          <p className="text-sm text-[#6B7280]">
            Last updated: November 2026 · Development Office, Enugu, Nigeria
          </p>
        </header>

        <div className="divide-y divide-[#E5E7EB]">
          <section className="py-7 space-y-3">
            <h2 className="text-base font-semibold text-[#111827]">
              1. Who We Are
            </h2>
            <p className="text-sm leading-7 text-[#374151]">
              This donation and ministry portal is operated by the Daughters of
              Divine Love Congregation — Development Office, Nigeria (P.O. Box
              546, Abakpa, Enugu, Enugu State, Nigeria). We are committed to
              protecting your personal information in accordance with the
              Nigeria Data Protection Act (NDPA) and applicable privacy
              standards.
            </p>
          </section>

          <section className="py-7 space-y-3">
            <h2 className="text-base font-semibold text-[#111827]">
              2. Information We Collect
            </h2>
            <ul className="list-disc pl-5 space-y-2.5 text-sm leading-7 text-[#374151]">
              <li>
                <strong className="font-semibold text-[#111827]">
                  Donations:
                </strong>{" "}
                When you make a one-time gift or become a Monthly Partner, we
                collect your WhatsApp/phone number, full name, email address,
                designated project or ministry, donation amount, and giving
                frequency.
              </li>
              <li>
                <strong className="font-semibold text-[#111827]">
                  Contact Inquiries:
                </strong>{" "}
                When you submit our contact form, we collect your name, email
                address, optional phone number, topic, and message.
              </li>
              <li>
                <strong className="font-semibold text-[#111827]">
                  Returning-Donor Auto-Fill:
                </strong>{" "}
                If you have completed a verified donation before, entering your
                phone number checks your browser&apos;s local storage and our
                verified donation records to fill in your name and email
                automatically.
              </li>
              <li>
                <strong className="font-semibold text-[#111827]">
                  Security &amp; Service Logs:
                </strong>{" "}
                We process IP addresses strictly for rate-limiting and abuse
                prevention, along with server error logs to keep payment
                processing reliable. We do not use advertising trackers.
              </li>
            </ul>
          </section>

          <section className="py-7 space-y-3">
            <h2 className="text-base font-semibold text-[#111827]">
              3. Payment Processing
            </h2>
            <p className="text-sm leading-7 text-[#334155]">
              All online payments (card, bank transfer, USSD, and OPay) are
              processed directly by Paystack. Your card numbers, CVV, and bank
              PINs are never transmitted to or stored on our servers. We store
              only your transaction reference, payment channel, amount, and
              verification status.
            </p>
          </section>

          <section className="py-7 space-y-3">
            <h2 className="text-base font-semibold text-[#111827]">
              4. How We Use &amp; Share Information
            </h2>
            <ul className="list-disc pl-5 space-y-2.5 text-sm leading-7 text-[#374151]">
              <li>
                To verify and record contributions in our Development Office
                ledger and allocate funds to the project you selected.
              </li>
              <li>
                To send official donation receipts via email (Resend) and/or
                WhatsApp.
              </li>
              <li>
                To respond to inquiries, prayer requests, or partnership
                questions.
              </li>
              <li>
                On our public homepage recent-gifts ticker, only a masked phone
                number (such as <code>+2348*****12</code>) is displayed. Full
                names, email addresses, and phone numbers are never shown
                publicly.
              </li>
              <li>
                We do not sell, rent, or trade donor information. Service
                providers (Paystack, Neon PostgreSQL, Vercel, and Resend)
                process data solely to run this portal.
              </li>
            </ul>
          </section>

          <section className="py-7 space-y-3">
            <h2 className="text-base font-semibold text-[#111827]">
              5. Cookies
            </h2>
            <p className="text-sm leading-7 text-[#374151]">
              Public visitors are not tracked with marketing or analytics
              cookies. An encrypted HTTP-only session cookie (
              <code>ddl_admin_session</code>) is used exclusively for authorized
              staff signing in to the Admin Portal.
            </p>
          </section>

          <section className="py-7 space-y-3">
            <h2 className="text-base font-semibold text-[#111827]">
              6. Monthly Subscriptions &amp; Your Rights
            </h2>
            <p className="text-sm leading-7 text-[#374151]">
              Monthly Partner donors can manage or cancel their recurring
              contribution at any time via the{" "}
              <strong className="font-semibold text-[#111827]">
                Manage Subscription
              </strong>{" "}
              link in their Paystack receipt email or by contacting us. You may
              also request access to, correction of, or deletion of your
              personal contact details, subject to statutory financial
              recordkeeping requirements.
            </p>
          </section>

          <section className="py-7 space-y-2">
            <h2 className="text-base font-semibold text-[#111827]">
              7. Contact
            </h2>
            <p className="text-sm leading-7 text-[#374151]">
              Daughters of Divine Love Development Office
              <br />
              P.O. Box 546, Abakpa, Enugu, Enugu State, Nigeria
              <br />
              Email:{" "}
              <a
                href="mailto:ddldevoff@gmail.com"
                className="font-medium text-[#004080] underline underline-offset-2"
              >
                ddldevoff@gmail.com
              </a>{" "}
              · Phone: 08037717508, 08104629455
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
