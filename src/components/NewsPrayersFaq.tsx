import { DONOR_FAQS } from "@/data/ddlData";
import { Plus, Minus } from "lucide-react";

export function NewsPrayersFaq() {
  return (
    <section
      id="news-prayers"
      aria-labelledby="news-prayers-heading"
      className="bg-[#FFFFFF] border-b border-[#E5E7EB]"
    >
      <div
        data-gsap="reveal"
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20"
      >
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Left: Prayers & Reflections Editorial Block */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-[#E5E7EB] bg-[#F7F7F4] p-7 sm:p-8 space-y-5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#004080]">
                News &amp; Prayers
              </p>

              <h2
                id="news-prayers-heading"
                className="font-serif text-2xl sm:text-3xl font-semibold text-[#111214]"
              >
                Congregational Prayer for Divine Love &amp; Benefactors
              </h2>

              <blockquote className="border-l-2 border-[#004080] pl-4 font-serif italic text-base leading-relaxed text-[#111214]">
                “Lord Jesus Christ, Divine Love Incarnate, bless the Daughters
                of Divine Love and all who generously partner in our mission of
                compassion, healing, and liberation. Grant our elderly and
                infirm Sisters peace, and sustain our communities across the
                world.”
              </blockquote>

              <div className="border-t border-[#E5E7EB] pt-4 text-sm leading-relaxed text-[#525866] space-y-1.5">
                <p className="font-semibold text-[#111214]">
                  July 16 Foundation Day &amp; Monthly Dispatches
                </p>
                <p>
                  For official Congregational newsletters, feast day
                  reflections, or project updates, contact the Development
                  Office in Enugu at ddldevoff@gmail.com.
                </p>
              </div>
            </div>
          </div>

          {/* Right: Donor FAQ Accordion */}
          <div className="lg:col-span-7">
            <div className="space-y-2 mb-6">
              <p className="text-xs font-bold uppercase tracking-wider text-[#004080]">
                Donor Stewardship &amp; Transparency
              </p>
              <h3
                id="faq-heading"
                className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111214]"
              >
                Frequently Asked Questions
              </h3>
            </div>

            <div className="space-y-3" aria-labelledby="faq-heading">
              {DONOR_FAQS.map((faq) => (
                <details
                  key={faq.id}
                  className="ddl-accordion group rounded-xl border border-[#E5E7EB] bg-[#FFFFFF]"
                >
                  <summary className="flex items-center justify-between gap-4 px-5 py-4 text-left text-sm sm:text-base font-medium text-[#111214] hover:bg-[#F7F7F4] transition-colors rounded-xl">
                    <span>{faq.question}</span>
                    <span className="shrink-0 text-[#525866]" aria-hidden="true">
                      <Plus className="h-4 w-4 group-open:hidden" />
                      <Minus className="h-4 w-4 hidden group-open:block text-[#004080]" />
                    </span>
                  </summary>
                  <div className="border-t border-[#E5E7EB] px-5 py-4 text-sm leading-relaxed text-[#525866]">
                    {faq.answer}
                  </div>
                </details>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
