"use client";

import { useSyncExternalStore } from "react";
import {
  getServerRegions,
  getStoredRegions,
  subscribePortalStore,
} from "@/lib/adminStore";
import { ChevronDown, Globe2 } from "lucide-react";

const MISSION_ZONES = [
  {
    continent: "Africa",
    count: "6 Nations",
    countries: [
      { flag: "🇳🇬", name: "Nigeria", note: "Mother House & Generalate" },
      { flag: "🇬🇦", name: "Gabon" },
      { flag: "🇨🇲", name: "Cameroon" },
      { flag: "🇹🇩", name: "T'Chad" },
      { flag: "🇲🇱", name: "Mali" },
      { flag: "🇰🇪", name: "Kenya" },
    ],
  },
  {
    continent: "Europe",
    count: "5 Nations",
    countries: [
      { flag: "🏴󠁧󠁢󠁥󠁮󠁧󠁿", name: "England" },
      { flag: "🇩🇪", name: "Germany" },
      { flag: "🇨🇭", name: "Switzerland" },
      { flag: "🇮🇹", name: "Italy" },
      { flag: "🇫🇷", name: "France" },
    ],
  },
  {
    continent: "Americas & Caribbean",
    count: "4 Nations",
    countries: [
      { flag: "🇺🇸", name: "USA" },
      { flag: "🇨🇺", name: "Cuba" },
      { flag: "🇯🇲", name: "Jamaica" },
      { flag: "🇭🇹", name: "Haiti" },
    ],
  },
];

export function RegionsDirectory() {
  const regions = useSyncExternalStore(
    subscribePortalStore,
    getStoredRegions,
    getServerRegions
  );

  return (
    <section
      id="regions"
      aria-labelledby="regions-heading"
      className="bg-[#111214] text-white py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl space-y-2 mb-10">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#2DB5E8]">
            Global Regions &amp; Communities
          </p>
          <h2
            id="regions-heading"
            className="text-3xl sm:text-4xl font-bold tracking-tight text-white"
          >
            12 Regions Across 15 Countries of Mission
          </h2>
          <p className="text-sm sm:text-base leading-relaxed text-white/70">
            Select any region below to view provincial headquarters and
            secretariat details.
          </p>
        </div>

        {/* 12 Regions Grid */}
        <div
          data-gsap="stagger-group"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          {regions.map((region) => (
            <details
              key={region.name}
              data-gsap="stagger-item"
              className="ddl-accordion group rounded-2xl border border-white/10 bg-[#18191B]"
            >
              <summary className="flex items-center justify-between gap-3 px-5 py-4 cursor-pointer">
                <div>
                  <span className="block text-base font-semibold text-white">
                    {region.name}
                  </span>
                  <span className="block text-xs text-white/60 mt-0.5">
                    {region.headquarters}
                  </span>
                </div>
                <ChevronDown
                  className="h-4 w-4 shrink-0 text-[#2DB5E8] transition-transform duration-200 group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <div className="border-t border-white/10 bg-[#111214]/60 px-5 py-4 text-xs leading-relaxed text-white/75 space-y-2">
                <p>
                  <strong className="font-semibold text-white">
                    Region Group:
                  </strong>{" "}
                  {region.countryGroup}
                </p>
                <p>
                  <strong className="font-semibold text-white">
                    Provincial Address:
                  </strong>{" "}
                  {region.addressPlaceholder}
                </p>
                <p>
                  <strong className="font-semibold text-white">
                    Contact:
                  </strong>{" "}
                  {region.contactPlaceholder}
                </p>
              </div>
            </details>
          ))}
        </div>

        {/* Geographic Countries of Mission Directory */}
        <div data-gsap="reveal" className="mt-12 space-y-5">
          <div className="flex items-center gap-2.5">
            <Globe2 className="h-5 w-5 text-[#2DB5E8]" aria-hidden="true" />
            <h3 className="font-serif text-2xl font-semibold text-white">
              Countries of Mission (15 Nations)
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {MISSION_ZONES.map((zone) => (
              <div
                key={zone.continent}
                className="rounded-2xl border border-white/10 bg-[#18191B] p-6"
              >
                <div className="flex items-baseline justify-between border-b border-white/10 pb-3 mb-4">
                  <h4 className="text-base font-semibold text-white">
                    {zone.continent}
                  </h4>
                  <span className="text-xs font-semibold text-[#2DB5E8]">
                    {zone.count}
                  </span>
                </div>

                <ul className="divide-y divide-white/10">
                  {zone.countries.map((country) => (
                    <li
                      key={country.name}
                      className="flex items-center justify-between gap-3 py-2.5 text-sm"
                    >
                      <span className="flex items-center gap-2.5 font-medium text-white">
                        <span aria-hidden="true" className="text-base">
                          {country.flag}
                        </span>
                        <span>{country.name}</span>
                      </span>
                      {country.note && (
                        <span className="text-[11px] font-semibold text-[#2DB5E8]">
                          {country.note}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
