import Image from "next/image";
import { IMPACT_METRICS } from "@/data/ddlData";

const STEWARDSHIP_NOTES = [
  {
    title: "Project-Designated Giving",
    description:
      "Every gift is directed to the exact school, clinic, empowerment program, or Generalate appeal you choose.",
  },
  {
    title: "Stewarded by Professed Sisters",
    description:
      "Led globally by Superior General Rev. Mother Mary Anastasia Dike and coordinated in Nigeria by Sr. Mary Diana Eneduanya.",
  },
  {
    title: "Field Visits & Official Receipts",
    description:
      "Benefactors receive official acknowledgments from our Enugu secretariat and are warmly welcomed to visit our mission sites.",
  },
];

export function ImpactStrip({ onDonateClick }: { onDonateClick?: () => void }) {
  return (
    <section
      aria-label="Congregational Impact and Stewardship"
      className="border-b border-[#E5E7EB] bg-[#F7F7F4] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Centered Editorial Mission Statement */}
        <div data-gsap="reveal" className="mx-auto max-w-2xl text-center space-y-4">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#004080]">
            Accountability &amp; Stewardship
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#111214]">
            Empowering Communities Through Kindness and Care.
          </h2>
          <div className="pt-1">
            {onDonateClick ? (
              <button
                type="button"
                onClick={onDonateClick}
                className="inline-flex items-center rounded-full bg-[#2DB5E8] px-6 py-2.5 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#1B9ED0]"
              >
                Support Our Work
              </button>
            ) : (
              <a
                href="#donate"
                className="inline-flex items-center rounded-full bg-[#2DB5E8] px-6 py-2.5 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#1B9ED0]"
              >
                Support Our Work
              </a>
            )}
          </div>
        </div>

        {/* 4-Column Impact Metrics */}
        <div
          data-gsap="stagger-group"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          {IMPACT_METRICS.map((metric) => (
            <div
              key={metric.value}
              data-gsap="stagger-item"
              className="rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] p-6 flex flex-col justify-between"
            >
              <div>
                <p className="text-3xl sm:text-4xl font-bold tracking-tight text-[#111214] tabular-nums">
                  {metric.value}
                </p>
                <p className="mt-1.5 text-xs font-bold uppercase tracking-wider text-[#004080]">
                  {metric.label}
                </p>
              </div>
              <p className="mt-4 text-xs sm:text-sm leading-relaxed text-[#525866]">
                {metric.detail}
              </p>
            </div>
          ))}
        </div>

        {/* System Blue Stewardship Card */}
        <div
          data-gsap="reveal"
          className="rounded-2xl bg-[#004080] p-7 sm:p-10 text-white grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
        >
          <div className="lg:col-span-7 space-y-5">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#93C5FD]">
                How Your Generosity Reaches Those in Need
              </p>
              <h3 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-white">
                Together, We Can Do So Much
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {STEWARDSHIP_NOTES.map((note) => (
                <div
                  key={note.title}
                  className="rounded-xl bg-white/95 p-4 space-y-1.5 text-[#111214]"
                >
                  <h4 className="text-xs font-bold text-[#002B5C]">
                    {note.title}
                  </h4>
                  <p className="text-xs leading-relaxed text-[#525866]">
                    {note.description}
                  </p>
                </div>
              ))}
            </div>

            <div>
              {onDonateClick ? (
                <button
                  type="button"
                  onClick={onDonateClick}
                  className="inline-flex items-center rounded-full bg-[#2DB5E8] px-6 py-2.5 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#1B9ED0]"
                >
                  Donate Now →
                </button>
              ) : (
                <a
                  href="#donate"
                  className="inline-flex items-center rounded-full bg-[#2DB5E8] px-6 py-2.5 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#1B9ED0]"
                >
                  Donate Now →
                </a>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 overflow-hidden rounded-2xl border border-white/15 aspect-[4/3]">
            <Image
              src="/images/ddl-empowerment.jpg"
              alt="Women empowerment and skills training supported by the Daughters of Divine Love"
              width={800}
              height={600}
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
