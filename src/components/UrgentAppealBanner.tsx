"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { Building2 } from "lucide-react";
import {
  getServerAppeal,
  getStoredAppeal,
  subscribePortalStore,
} from "@/lib/adminStore";

interface ApiAppeal {
  eyebrow?: string;
  title?: string;
  description?: string;
  locationNote?: string;
  pinned?: boolean;
}

interface UrgentAppealBannerProps {
  onContributeClick: () => void;
}

export function UrgentAppealBanner({
  onContributeClick,
}: UrgentAppealBannerProps) {
  const fallbackAppeal = useSyncExternalStore(
    subscribePortalStore,
    getStoredAppeal,
    getServerAppeal
  );
  const [apiAppeal, setApiAppeal] = useState<ApiAppeal | null>(null);

  useEffect(() => {
    let active = true;
    async function loadAppeal() {
      try {
        const res = await fetch("/api/appeals");
        if (!res.ok || !active) return;
        const data = (await res.json()) as { appeal?: ApiAppeal };
        if (data.appeal && active) {
          setApiAppeal(data.appeal);
        }
      } catch {
        // Retain fallback appeal on network error
      }
    }
    loadAppeal();
    return () => {
      active = false;
    };
  }, []);

  if (apiAppeal?.pinned === false) {
    return null;
  }

  const appeal = {
    eyebrow: apiAppeal?.eyebrow ?? fallbackAppeal.eyebrow,
    title: apiAppeal?.title ?? fallbackAppeal.title,
    description: apiAppeal?.description ?? fallbackAppeal.description,
    locationNote: apiAppeal?.locationNote ?? fallbackAppeal.locationNote,
  };

  return (
    <section
      aria-labelledby="urgent-appeal-heading"
      className="bg-[#111214] text-white py-14 sm:py-18"
    >
      <div
        data-gsap="reveal"
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
      >
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-stretch">
          {/* Left: Sky Cyan Appeal Card matching Reference Design */}
          <div className="lg:col-span-5 rounded-2xl bg-[#2DB5E8] p-7 sm:p-9 text-[#111214] flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <span className="inline-flex items-center rounded-full bg-white px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#111214]">
                {appeal.eyebrow}
              </span>

              <h2
                id="urgent-appeal-heading"
                className="text-2xl sm:text-3xl font-bold tracking-tight leading-snug text-[#111214]"
              >
                {appeal.title}
              </h2>

              <p className="text-sm leading-relaxed text-[#111214]/85">
                {appeal.description}
              </p>

              <div className="flex items-center gap-2 text-xs font-semibold text-[#111214]/80 pt-1">
                <Building2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{appeal.locationNote}</span>
              </div>
            </div>

            <div className="pt-4 border-t border-[#111214]/15 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onContributeClick}
                className="inline-flex items-center justify-center rounded-full bg-[#111214] px-5 py-2.5 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#27292D]"
              >
                Contribute to This Project
              </button>
              <a
                href="#projects"
                className="text-xs sm:text-sm font-semibold text-[#111214] hover:underline underline-offset-4"
              >
                View all ministries →
              </a>
            </div>
          </div>

          {/* Right: Full-Bleed Construction Photo + 3 Impact Stat Overlays */}
          <div className="lg:col-span-7 relative min-h-[300px] sm:min-h-[380px] overflow-hidden rounded-2xl border border-white/10">
            <Image
              src="/images/ddl-generalate-construction.jpg"
              alt="Active construction of the DDL Generalate Retirement Home in Enugu, Nigeria"
              fill
              sizes="(min-width: 1024px) 58vw, 100vw"
              className="object-cover"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111214] via-[#111214]/25 to-transparent"
            />
            <div className="relative z-10 h-full flex flex-col justify-end p-6 sm:p-8">
              <div className="grid grid-cols-3 gap-4 border-t border-white/20 pt-5">
                <div>
                  <p className="text-xl sm:text-3xl font-bold text-white tabular-nums">
                    1,000+
                  </p>
                  <p className="text-[11px] sm:text-xs text-white/75">
                    Professed Sisters
                  </p>
                </div>
                <div>
                  <p className="text-xl sm:text-3xl font-bold text-[#60A5FA] tabular-nums">
                    12
                  </p>
                  <p className="text-[11px] sm:text-xs text-white/75">
                    Global Regions
                  </p>
                </div>
                <div>
                  <p className="text-xl sm:text-3xl font-bold text-[#2DB5E8] tabular-nums">
                    15
                  </p>
                  <p className="text-[11px] sm:text-xs text-white/75">
                    Mission Nations
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
