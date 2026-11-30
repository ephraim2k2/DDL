import Image from "next/image";
import Link from "next/link";
import { ArrowUp, Mail, MapPin, Phone } from "lucide-react";

export function Footer({ onDonateClick }: { onDonateClick?: () => void }) {
  return (
    <footer className="bg-[#111214] text-white">
      {/* Sky Cyan Pre-Footer CTA Band matching Reference Design */}
      <div className="bg-[#2DB5E8] text-[#111214]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#111214]/75">
              Daughters of Divine Love · Est. July 16, 1969
            </p>
            <h2 className="mt-1 text-xl sm:text-2xl font-bold tracking-tight text-[#111214]">
              “Generous Loving Response to Divine Love Incarnate.”
            </h2>
          </div>
          {onDonateClick ? (
            <button
              type="button"
              onClick={onDonateClick}
              className="shrink-0 inline-flex items-center rounded-full bg-[#111214] px-6 py-3 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#27292D]"
            >
              Support Our Mission
            </button>
          ) : (
            <a
              href="#donate"
              className="shrink-0 inline-flex items-center rounded-full bg-[#111214] px-6 py-3 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#27292D]"
            >
              Support Our Mission
            </a>
          )}
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-12 pb-10">

        {/* 3-Column Architectural Grid */}
        <div
          data-gsap="stagger-group"
          className="grid grid-cols-1 gap-10 py-12 sm:grid-cols-2 lg:grid-cols-12"
        >
          {/* Column 1: Identity */}
          <div
            data-gsap="stagger-item"
            className="lg:col-span-5 space-y-4"
          >
            <div className="flex items-center gap-3">
              <Image
                src="/images/ddl-logo.png"
                alt="Congregation of the Daughters of Divine Love Crest"
                width={64}
                height={46}
                className="h-12 w-auto shrink-0 object-contain"
              />
              <div>
                <p className="text-base font-semibold tracking-tight text-white">
                  Daughters of Divine Love
                </p>
                <p className="text-xs text-white/70">
                  Development Office, Nigeria
                </p>
              </div>
            </div>

            <p className="text-sm leading-relaxed text-white/75 max-w-sm">
              An International Congregation of Pontifical Rights founded in
              Ukpor, Anambra State by Most Rev. Godfrey Mary Paul Okoye,
              C.S.Sp., serving across 12 regions and 15 countries.
            </p>
          </div>

          {/* Column 2: Portal Navigation */}
          <div
            data-gsap="stagger-item"
            className="lg:col-span-3 space-y-3"
          >
            <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-[#2DB5E8]">
              Navigation
            </h3>
            <ul className="space-y-2.5 text-sm text-white/80">
              <li>
                <a href="#home" className="hover:text-white transition-colors">
                  Home
                </a>
              </li>
              <li>
                <a href="#about" className="hover:text-white transition-colors">
                  Charism &amp; Mission
                </a>
              </li>
              <li>
                <a
                  href="#heritage"
                  className="hover:text-white transition-colors"
                >
                  Heritage &amp; Founder
                </a>
              </li>
              <li>
                <a
                  href="#projects"
                  className="hover:text-white transition-colors"
                >
                  Projects &amp; Ministries
                </a>
              </li>
              <li>
                <a
                  href="#regions"
                  className="hover:text-white transition-colors"
                >
                  12 Global Regions
                </a>
              </li>
              <li>
                <a
                  href="#news-prayers"
                  className="hover:text-white transition-colors"
                >
                  Prayers &amp; FAQ
                </a>
              </li>
              <li>
                <Link
                  href="/privacy"
                  className="hover:text-white transition-colors"
                >
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/admin"
                  className="hover:text-white transition-colors"
                >
                  Admin Portal
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Official Contact */}
          <div
            data-gsap="stagger-item"
            className="lg:col-span-4 space-y-3"
          >
            <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-[#2DB5E8]">
              Development Office, Nigeria
            </h3>
            <ul className="space-y-3 text-sm text-white/80">
              <li className="flex items-start gap-2.5">
                <MapPin
                  className="h-4 w-4 shrink-0 text-white mt-0.5"
                  aria-hidden="true"
                />
                <span>
                  P.O. Box 546, Abakpa, Enugu, Enugu State, Nigeria
                  <span className="block text-xs text-white/65 mt-0.5">
                    Generalate located in Trans Ekulu, Enugu
                  </span>
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone
                  className="h-4 w-4 shrink-0 text-white"
                  aria-hidden="true"
                />
                <span>
                  <a
                    href="tel:08037717508"
                    className="hover:text-white transition-colors"
                  >
                    08037717508
                  </a>
                  ,{" "}
                  <a
                    href="tel:08104629455"
                    className="hover:text-white transition-colors"
                  >
                    08104629455
                  </a>
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail
                  className="h-4 w-4 shrink-0 text-white"
                  aria-hidden="true"
                />
                <a
                  href="mailto:ddldevoff@gmail.com"
                  className="hover:text-white transition-colors break-all"
                >
                  ddldevoff@gmail.com
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Copyright Bar (No Social Media Links per specification) */}
        <div className="border-t border-white/15 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/65">
          <p>
            © 2026 Daughters of Divine Love Congregation &amp; Development
            Office, Nigeria.
          </p>
          <div className="flex items-center gap-5">
            <Link
              href="/privacy"
              className="text-white/80 hover:text-white transition-colors"
            >
              Privacy Policy
            </Link>
            <a
              href="#home"
              className="inline-flex items-center gap-1.5 text-white/80 hover:text-white transition-colors"
            >
              <span>Back to top</span>
              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
