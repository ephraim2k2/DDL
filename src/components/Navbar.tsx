"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Menu, X } from "lucide-react";

interface RecentDonorTickerItem {
  id: string;
  donorName: string;
  amount: number;
  currency: "NGN" | "USD";
  projectTitle: string;
}

const NAV_LINKS = [
  { label: "Home", href: "#home" },
  { label: "About & Heritage", href: "#about" },
  { label: "Projects", href: "#projects" },
  { label: "Regions", href: "#regions" },
  { label: "News & Prayers", href: "#news-prayers" },
  { label: "Contact", href: "#contact" },
];

export function Navbar({ onDonateClick }: { onDonateClick?: () => void }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [recentDonations, setRecentDonations] = useState<
    RecentDonorTickerItem[]
  >([]);

  useEffect(() => {
    let active = true;
    fetch("/api/portal")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && Array.isArray(data?.recentDonations)) {
          setRecentDonations(data.recentDonations);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const formatAmount = (amount: number, currency: "NGN" | "USD") =>
    currency === "USD"
      ? `$${amount.toLocaleString()}`
      : `₦${amount.toLocaleString()}`;

  return (
    <>
      <div className="bg-[#C81E1E] text-white">
        <div className="mx-auto flex min-h-9 max-w-7xl items-center px-4 py-1.5 text-xs sm:px-6 lg:px-8">
          <div className="ddl-ticker-wrap min-w-0 flex-1 overflow-hidden">
            {recentDonations.length > 0 ? (
              <div className="ddl-ticker-track">
                {[0, 1].map((dupIdx) => (
                  <div
                    key={dupIdx}
                    aria-hidden={dupIdx === 1}
                    className="flex shrink-0 items-center gap-6 pr-6"
                  >
                    {recentDonations.map((donor) => (
                      <span
                        key={`${dupIdx}-${donor.id}`}
                        className="inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <span className="font-semibold">{donor.donorName}</span>
                        <span className="text-white/90">donated</span>
                        <span className="font-semibold tabular-nums">
                          {formatAmount(donor.amount, donor.currency)}
                        </span>
                        <span className="text-white/85">
                          toward {donor.projectTitle}
                        </span>
                        <span aria-hidden="true" className="text-white/50 pl-4">
                          •
                        </span>
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            ) : (
              <p className="truncate font-medium">
                Urgent Appeal: Sisters&apos; Retirement Home — Generalate, Enugu
              </p>
            )}
          </div>
        </div>
      </div>

      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#111214]/95 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          {/* Brand */}
          <a
            href="#home"
            className="flex items-center py-1"
            aria-label="Daughters of Divine Love Home"
          >
            <Image
              src="/images/ddl-logo.png"
              alt="Congregation of the Daughters of Divine Love Crest"
              width={56}
              height={40}
              priority
              className="h-10 w-auto shrink-0 object-contain"
            />
          </a>

          {/* Desktop Nav Links */}
          <nav aria-label="Primary" className="hidden lg:flex items-center gap-1">
            <ul className="flex items-center gap-1">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className="inline-flex items-center rounded-full px-3.5 py-1.5 text-xs font-medium text-white/75 hover:bg-white/10 hover:text-white transition-colors"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          {/* Right CTA + Mobile Toggle */}
          <div className="flex items-center gap-2">
            {onDonateClick ? (
              <button
                type="button"
                onClick={onDonateClick}
                className="inline-flex items-center rounded-full bg-[#2DB5E8] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1B9ED0]"
              >
                Donate Now
              </button>
            ) : (
              <a
                href="#donate"
                className="inline-flex items-center rounded-full bg-[#2DB5E8] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1B9ED0]"
              >
                Donate Now
              </a>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-primary-nav"
              aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
              className="inline-flex lg:hidden items-center justify-center h-9 w-9 rounded-full border border-white/15 bg-white/5 text-white hover:bg-white/15 transition-colors"
            >
              {mobileOpen ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Menu className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <nav
            id="mobile-primary-nav"
            aria-label="Mobile Primary"
            className="mb-3 rounded-2xl border border-white/15 bg-[#18191B] p-3 lg:hidden"
          >
            <ul className="space-y-1">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center min-h-[44px] rounded-xl px-4 py-2 text-sm font-medium text-white/90 hover:bg-white/10 transition-colors"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>
    </header>
    </>
  );
}
