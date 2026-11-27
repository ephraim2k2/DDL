"use client";

import { useState, useRef } from "react";
import {
  CONGREGATIONAL_STATEMENTS,
  DEVELOPMENT_OFFICE_STATEMENTS,
} from "@/data/ddlData";

type StatementTab = "congregation" | "development-office";

export function AboutStatements() {
  const [activeTab, setActiveTab] =
    useState<StatementTab>("development-office");
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    const tabs: StatementTab[] = ["congregation", "development-office"];
    let nextIndex = index;

    if (e.key === "ArrowRight") {
      nextIndex = (index + 1) % tabs.length;
    } else if (e.key === "ArrowLeft") {
      nextIndex = (index - 1 + tabs.length) % tabs.length;
    } else if (e.key === "Home") {
      nextIndex = 0;
    } else if (e.key === "End") {
      nextIndex = tabs.length - 1;
    } else {
      return;
    }

    e.preventDefault();
    setActiveTab(tabs[nextIndex]);
    tabRefs.current[nextIndex]?.focus();
  };

  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="border-b border-[#E5E7EB] bg-[#FFFFFF] py-16 sm:py-20"
    >
      <div
        data-gsap="reveal"
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
      >
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between border-b border-[#E5E7EB] pb-8">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#004080]">
              Identity &amp; Purpose
            </p>
            <h2
              id="about-heading"
              className="text-3xl sm:text-4xl font-bold tracking-tight text-[#111214]"
            >
              Charism, Vision &amp; Mission
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Statement Perspective"
            className="flex overflow-x-auto border-b border-[#E5E7EB] lg:border-b-0"
          >
            <button
              ref={(el) => {
                tabRefs.current[0] = el;
              }}
              type="button"
              role="tab"
              id="tab-congregation"
              aria-selected={activeTab === "congregation"}
              tabIndex={activeTab === "congregation" ? 0 : -1}
              onClick={() => setActiveTab("congregation")}
              onKeyDown={(e) => handleKeyDown(e, 0)}
              className={`flex-none whitespace-nowrap px-5 py-3 text-sm font-semibold transition-colors ${
                activeTab === "congregation"
                  ? "text-[#111214]"
                  : "text-[#525866] hover:text-[#111214]"
              }`}
            >
              Congregational Statements
            </button>

            <button
              ref={(el) => {
                tabRefs.current[1] = el;
              }}
              type="button"
              role="tab"
              id="tab-dev-office"
              aria-selected={activeTab === "development-office"}
              tabIndex={activeTab === "development-office" ? 0 : -1}
              onClick={() => setActiveTab("development-office")}
              onKeyDown={(e) => handleKeyDown(e, 1)}
              className={`flex-none whitespace-nowrap px-5 py-3 text-sm font-semibold transition-colors ${
                activeTab === "development-office"
                  ? "text-[#111214]"
                  : "text-[#525866] hover:text-[#111214]"
              }`}
            >
              DDL Development Office, Nigeria
            </button>
          </div>
        </div>

        <div className="mt-10">
          <div
            role="tabpanel"
            aria-labelledby="tab-congregation"
            hidden={activeTab !== "congregation"}
            tabIndex={activeTab === "congregation" ? 0 : undefined}
          >
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
              {CONGREGATIONAL_STATEMENTS.items.map((item) => (
                <article
                  key={item.label}
                  className="flex flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-[#F7F7F4] p-7"
                >
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#004080]">
                      {item.label}
                    </p>
                    <blockquote className="mt-4 font-serif text-lg sm:text-xl leading-relaxed text-[#111214]">
                      {item.text}
                    </blockquote>
                  </div>
                  <div className="mt-6 border-t border-[#E5E7EB] pt-4 text-xs font-medium text-[#525866]">
                    {CONGREGATIONAL_STATEMENTS.heading}
                  </div>
                </article>
              ))}
            </div>
          </div>

          <div
            role="tabpanel"
            aria-labelledby="tab-dev-office"
            hidden={activeTab !== "development-office"}
            tabIndex={activeTab === "development-office" ? 0 : undefined}
          >
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {DEVELOPMENT_OFFICE_STATEMENTS.items.map((item) => (
                <article
                  key={item.label}
                  className="flex flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-[#F7F7F4] p-8"
                >
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#004080]">
                      {item.label}
                    </p>
                    <blockquote className="mt-4 font-serif text-xl sm:text-2xl leading-relaxed text-[#111214]">
                      {item.text}
                    </blockquote>
                  </div>
                  <div className="mt-6 border-t border-[#E5E7EB] pt-4 text-xs font-medium text-[#525866]">
                    {DEVELOPMENT_OFFICE_STATEMENTS.heading}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
