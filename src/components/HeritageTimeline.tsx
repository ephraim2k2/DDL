import Image from "next/image";
import { HERITAGE_TIMELINE } from "@/data/ddlData";

const MILESTONE_IMAGES = [
  {
    src: "/images/ddl-market-ministry.jpg",
    alt: "Daughters of Divine Love community outreach in Nigeria",
  },
  {
    src: "/images/hero-education.jpg",
    alt: "Catholic formation and education ministry",
  },
  {
    src: "/images/ddl-hospital-visit.jpg",
    alt: "Sisters visiting and caring for the sick",
  },
  {
    src: "/images/ddl-empowerment.jpg",
    alt: "Development Office empowerment and vocational training",
  },
  {
    src: "/images/ddl-generalate-construction.jpg",
    alt: "Generalate and Mother House development in Enugu",
  },
];

export function HeritageTimeline() {
  return (
    <section
      id="heritage"
      aria-labelledby="heritage-heading"
      className="border-b border-[#E5E7EB] bg-[#FFFFFF] py-16 sm:py-20"
    >
      <div
        data-gsap="reveal"
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10"
      >
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#004080]">
            Heritage &amp; Foundation
          </p>
          <h2
            id="heritage-heading"
            className="text-3xl sm:text-4xl font-bold tracking-tight text-[#111214]"
          >
            From Ukpor in 1969 to a Global Mission
          </h2>
          <p className="text-sm sm:text-base leading-relaxed text-[#525866]">
            Born amidst the humanitarian trials of the Nigeria-Biafra war, the
            Daughters of Divine Love have grown through faith, resilience, and
            steadfast stewardship.
          </p>
        </div>

        {/* Pictorial Documentary Photo Strip */}
        <div
          data-gsap="stagger-group"
          className="grid grid-cols-1 gap-4 md:grid-cols-12"
        >
          <div
            data-gsap="stagger-item"
            className="md:col-span-6 relative min-h-[220px] sm:min-h-[260px] overflow-hidden rounded-2xl border border-[#E5E7EB]"
          >
            <Image
              src="/images/ddl-hero-community.jpg"
              alt="Rural community members supported by Daughters of Divine Love"
              fill
              sizes="(min-width: 768px) 50vw, 100vw"
              className="object-cover"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111214]/80 via-transparent to-transparent"
            />
            <div className="relative z-10 h-full flex flex-col justify-end p-5 text-white">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#2DB5E8]">
                July 16, 1969 · Ukpor
              </span>
              <p className="mt-0.5 text-sm sm:text-base font-semibold">
                Founded in Compassion &amp; Humanitarian Service
              </p>
            </div>
          </div>

          <div
            data-gsap="stagger-item"
            className="md:col-span-3 relative min-h-[200px] sm:min-h-[260px] overflow-hidden rounded-2xl border border-[#E5E7EB]"
          >
            <Image
              src="/images/ddl-water-outreach.jpg"
              alt="Clean water outreach across Nigerian communities"
              fill
              sizes="(min-width: 768px) 25vw, 100vw"
              className="object-cover"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111214]/80 via-transparent to-transparent"
            />
            <div className="relative z-10 h-full flex flex-col justify-end p-5 text-white">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#8CC63F]">
                15 Nations
              </span>
              <p className="mt-0.5 text-sm font-semibold">
                Clean Water &amp; Rural Outreach
              </p>
            </div>
          </div>

          <div
            data-gsap="stagger-item"
            className="md:col-span-3 relative min-h-[200px] sm:min-h-[260px] overflow-hidden rounded-2xl border border-[#E5E7EB]"
          >
            <Image
              src="/images/ddl-healthcare.jpg"
              alt="Healthcare and clinical mission of the Daughters of Divine Love"
              fill
              sizes="(min-width: 768px) 25vw, 100vw"
              className="object-cover"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111214]/80 via-transparent to-transparent"
            />
            <div className="relative z-10 h-full flex flex-col justify-end p-5 text-white">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#2DB5E8]">
                1,000+ Sisters
              </span>
              <p className="mt-0.5 text-sm font-semibold">
                Healing &amp; Clinical Care
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-10 items-start">
          {/* Pictorial Milestone Cards */}
          <div className="lg:col-span-7 space-y-4">
            <ol data-gsap="stagger-group" className="space-y-4">
              {HERITAGE_TIMELINE.map((milestone, idx) => {
                const photo = MILESTONE_IMAGES[idx % MILESTONE_IMAGES.length];
                return (
                  <li
                    key={milestone.date}
                    data-gsap="stagger-item"
                    className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-[#F7F7F4] grid grid-cols-1 sm:grid-cols-12"
                  >
                    <div className="sm:col-span-4 relative min-h-[160px] sm:min-h-full overflow-hidden border-b sm:border-b-0 sm:border-r border-[#E5E7EB]">
                      <Image
                        src={photo.src}
                        alt={photo.alt}
                        fill
                        sizes="(min-width: 640px) 220px, 100vw"
                        className="object-cover"
                      />
                      <span className="absolute top-3 left-3 rounded-full bg-[#004080] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
                        {milestone.date}
                      </span>
                    </div>

                    <div className="sm:col-span-8 p-5 sm:p-6 flex flex-col justify-center">
                      <h3 className="text-base sm:text-lg font-bold tracking-tight text-[#111214]">
                        {milestone.title}
                      </h3>
                      <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[#525866]">
                        {milestone.description}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* Pictorial Founder Spotlight Card */}
          <aside className="lg:col-span-5">
            <div className="sticky top-24 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-[#F7F7F4]">
              <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-[#E5E7EB]">
                <Image
                  src="/images/appeal-generalate.jpg"
                  alt="Daughters of Divine Love Generalate heritage and legacy"
                  fill
                  sizes="(min-width: 1024px) 420px, 100vw"
                  className="object-cover"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111214]/85 via-[#111214]/25 to-transparent"
                />
                <div className="relative z-10 h-full flex flex-col justify-end p-6 text-white">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#2DB5E8]">
                    Founder Spotlight · 1915 – 1977
                  </p>
                  <h3 className="mt-1 text-xl sm:text-2xl font-bold leading-snug">
                    Most Rev. Godfrey Mary Paul Okoye, C.S.Sp.
                  </h3>
                </div>
              </div>

              <div className="p-6 sm:p-7 space-y-5">
                <dl className="divide-y divide-[#E5E7EB] text-sm">
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="font-medium text-[#525866]">Born</dt>
                    <dd className="text-right font-semibold text-[#111214]">
                      Dec 19, 1915 • Ifitedunu
                    </dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="font-medium text-[#525866]">
                      Ordained Priest
                    </dt>
                    <dd className="text-right font-semibold text-[#111214]">
                      July 27, 1947
                    </dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="font-medium text-[#525866]">Port Harcourt</dt>
                    <dd className="text-right font-semibold text-[#111214]">
                      First Bishop (1961–1970)
                    </dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="font-medium text-[#525866]">Enugu</dt>
                    <dd className="text-right font-semibold text-[#111214]">
                      Second Bishop (1970–1977)
                    </dd>
                  </div>
                </dl>

                <p className="text-xs sm:text-sm leading-relaxed text-[#525866] border-t border-[#E5E7EB] pt-4">
                  Founded the Daughters of Divine Love on July 16, 1969, in
                  refugee conditions at Ukpor, Anambra State, instilling a
                  spirit of compassionate service and total trust in Divine
                  Providence.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
