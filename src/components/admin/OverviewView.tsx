"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import gsap from "gsap";
import type { AdminDonation, AdminProject } from "./adminMockData";
import type { ContactInquiryItem } from "./ContentManagerView";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  FolderKanban,
  Mail,
  Plus,
  Search,
  Users,
  Wallet,
} from "lucide-react";

interface OverviewViewProps {
  appealTarget: number;
  appealRaised: number;
  appealPinned: boolean;
  onUpdateAppeal: (target: number, raised: number, pinned: boolean) => void;
  donations: AdminDonation[];
  projects: AdminProject[];
  inquiries?: ContactInquiryItem[];
  onVerifyDonation: (id: string) => void;
  onSendReceipt: (id: string) => void;
  onNavigateView: (view: "projects" | "donations" | "content") => void;
  onOpenNewProject: () => void;
}

const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

function formatCompactNgn(amount: number): string {
  if (amount >= 1_000_000) {
    const m = amount / 1_000_000;
    return `₦${Number.isInteger(m) ? m : m.toFixed(1)}M`;
  }
  return `₦${amount.toLocaleString()}`;
}

function parseDonationDate(dateStr: string): {
  day: number;
  monthIdx: number;
  year: number;
} {
  const match = dateStr.match(/\b(\d{1,2})\s+([A-Za-z]{3})\b.*?\b(\d{4})\b/);
  if (match) {
    const day = Number(match[1]);
    const idx = MONTH_LABELS.findIndex(
      (m) => m.toLowerCase() === match[2].toLowerCase()
    );
    const yr = Number(match[3]);
    if (idx !== -1 && yr > 2000 && day >= 1 && day <= 31) {
      return { day, monthIdx: idx, year: yr };
    }
  }
  const parsed = new Date(dateStr);
  if (!Number.isNaN(parsed.getTime())) {
    return {
      day: parsed.getDate(),
      monthIdx: parsed.getMonth(),
      year: parsed.getFullYear(),
    };
  }
  const now = new Date();
  return {
    day: now.getDate(),
    monthIdx: now.getMonth(),
    year: now.getFullYear(),
  };
}

export function OverviewView({
  appealTarget,
  appealRaised,
  appealPinned,
  onUpdateAppeal,
  donations,
  projects,
  inquiries = [],
  onVerifyDonation,
  onSendReceipt,
  onNavigateView,
  onOpenNewProject,
}: OverviewViewProps) {
  const [hideBalance, setHideBalance] = useState(false);
  const [flowPeriod, setFlowPeriod] = useState<
    "Monthly" | "Annually" | "All Time"
  >("Annually");
  const [hoveredBarIdx, setHoveredBarIdx] = useState<number | null>(null);
  const [tableSearch, setTableSearch] = useState("");
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [carouselTransition, setCarouselTransition] = useState(true);
  const [carouselPaused, setCarouselPaused] = useState(false);
  const dashboardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (projects.length <= 1 || carouselPaused) return;
    const timer = window.setInterval(() => {
      setCarouselTransition(true);
      setCarouselIndex((prev) =>
        prev >= projects.length ? 1 : prev + 1
      );
    }, 4500);
    return () => window.clearInterval(timer);
  }, [projects.length, carouselPaused]);

  useEffect(() => {
    const root = dashboardRef.current;
    if (!root) return;

    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const ctx = gsap.context(() => {
        gsap.from("[data-admin-card]", {
          y: 8,
          opacity: 0,
          duration: 0.3,
          stagger: 0.03,
          ease: "power2.out",
          clearProps: "transform,opacity",
        });

        gsap.from("[data-admin-bar]", {
          scaleY: 0,
          transformOrigin: "bottom",
          duration: 0.34,
          stagger: 0.018,
          delay: 0.06,
          ease: "power2.out",
          clearProps: "transform",
        });
      }, root);

      return () => ctx.revert();
    });

    return () => mm.revert();
  }, []);

  const verifiedDonations = donations.filter((d) => d.status === "Verified");
  const completedProjectsCount = projects.filter(
    (p) =>
      Boolean(p.completed) || (p.targetNgn > 0 && p.raisedNgn >= p.targetNgn)
  ).length;
  const inProgressProjectsCount = projects.length - completedProjectsCount;
  const unreadMessagesCount = inquiries.filter(
    (i) => i.status === "Unread"
  ).length;
  const repliedMessagesCount = inquiries.length - unreadMessagesCount;

  const verifiedNgnDonations = verifiedDonations.filter(
    (d) => d.currency === "NGN"
  );
  const verifiedNgnTotal = verifiedNgnDonations.reduce(
    (sum, d) => sum + d.amount,
    0
  );

  const averageGiftNgn =
    verifiedNgnDonations.length > 0
      ? Math.round(verifiedNgnTotal / verifiedNgnDonations.length)
      : 0;

  const uniqueDonorsCount = verifiedDonations.length;

  const publishedProjectsCount = projects.filter(
    (p) => p.status === "Published"
  ).length;
  const draftProjectsCount = projects.length - publishedProjectsCount;
  const publishedPercent =
    projects.length > 0
      ? Math.round((publishedProjectsCount / projects.length) * 100)
      : 0;

  const heroDisplayAmount = `₦${verifiedNgnTotal.toLocaleString()}`;

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonthIdx = now.getMonth();

  const periodDonations =
    flowPeriod === "Monthly"
      ? donations.filter((d) => {
          const p = parseDonationDate(d.date);
          return p.year === currentYear && p.monthIdx === currentMonthIdx;
        })
      : flowPeriod === "Annually"
        ? donations.filter(
            (d) => parseDonationDate(d.date).year === currentYear
          )
        : donations;

  const rawBuckets =
    flowPeriod === "Monthly"
      ? [
          { label: "Week 1", minDay: 1, maxDay: 7 },
          { label: "Week 2", minDay: 8, maxDay: 14 },
          { label: "Week 3", minDay: 15, maxDay: 21 },
          { label: "Week 4", minDay: 22, maxDay: 31 },
        ].map((wk) => {
          const items = periodDonations.filter((d) => {
            const day = parseDonationDate(d.date).day;
            return day >= wk.minDay && day <= wk.maxDay;
          });
          return {
            label: wk.label,
            amount: items.reduce((sum, d) => sum + d.amount, 0),
            count: items.length,
          };
        })
      : MONTH_LABELS.map((label, idx) => {
          const items = periodDonations.filter(
            (d) => parseDonationDate(d.date).monthIdx === idx
          );
          return {
            label,
            amount: items.reduce((sum, d) => sum + d.amount, 0),
            count: items.length,
          };
        });

  const donationsChartTotal = rawBuckets.reduce((a, b) => a + b.amount, 0);
  const maxBucketTotal = Math.max(...rawBuckets.map((b) => b.amount), 0);
  const defaultPeakIdx =
    maxBucketTotal > 0
      ? rawBuckets.findIndex((b) => b.amount === maxBucketTotal)
      : -1;
  const activeBarIdx =
    hoveredBarIdx !== null ? hoveredBarIdx : defaultPeakIdx;

  const chartBars = rawBuckets.map((bucket, idx) => {
    const height =
      maxBucketTotal > 0 && bucket.amount > 0
        ? Math.max(16, Math.round((bucket.amount / maxBucketTotal) * 90))
        : 6;
    return {
      idx,
      label: bucket.label,
      rawAmount: bucket.amount,
      count: bucket.count,
      amountLabel: formatCompactNgn(bucket.amount),
      height,
      active: idx === activeBarIdx,
    };
  });

  const trimmedSearch = tableSearch.trim().toLowerCase();
  const filteredDonations = trimmedSearch
    ? donations.filter(
        (d) =>
          d.donorName.toLowerCase().includes(trimmedSearch) ||
          d.donorEmail.toLowerCase().includes(trimmedSearch) ||
          d.projectTitle.toLowerCase().includes(trimmedSearch) ||
          d.channel.toLowerCase().includes(trimmedSearch) ||
          d.date.toLowerCase().includes(trimmedSearch) ||
          d.id.toLowerCase().includes(trimmedSearch)
      )
    : donations.slice(0, 5);

  const maxSlideIndex = projects.length > 1 ? projects.length : 0;
  const safeCarouselIndex = Math.min(Math.max(0, carouselIndex), maxSlideIndex);
  const activeDotIndex =
    projects.length > 0 ? safeCarouselIndex % projects.length : 0;
  const carouselSlides =
    projects.length > 1 ? [...projects, projects[0]] : projects;

  return (
    <div ref={dashboardRef} className="space-y-4">
      {/* Top Page Title & Period Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#0F172A]">
            Welcome, Admin{" "}
            <span aria-hidden="true" className="ddl-wave">
              👋
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-[#475569] mt-1">
            Overview of contributions, active projects, and donor records.
          </p>
        </div>
      </div>

      {/* Main Bento Grid (Row 1 & Row 2 equal-height pairs, 30% tighter spacing) */}
      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-12 items-stretch">
        {/* Row 1 Left: Hero Total Contributions Card */}
        <div
          data-admin-card
          className="lg:col-span-6 h-full relative overflow-hidden rounded-2xl border border-[#111214] bg-[#111214] p-6 flex flex-col justify-between gap-6 text-white"
        >
          {/* Subtle Marian Blue Glow & Architectural Card Pattern */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(45,181,232,0.22),transparent_58%),radial-gradient(circle_at_bottom_right,rgba(230,198,103,0.12),transparent_46%)]"
          />
          <svg
            aria-hidden="true"
            viewBox="0 0 400 240"
            fill="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
            preserveAspectRatio="xMaxYMid slice"
          >
            <defs>
              <pattern
                id="ddl-hero-dots"
                x="0"
                y="0"
                width="16"
                height="16"
                patternUnits="userSpaceOnUse"
              >
                <circle cx="1.5" cy="1.5" r="1" fill="#FFFFFF" fillOpacity="0.07" />
              </pattern>
            </defs>
            <rect width="400" height="240" fill="url(#ddl-hero-dots)" />
            <circle
              cx="360"
              cy="40"
              r="140"
              stroke="#FFFFFF"
              strokeOpacity="0.08"
              strokeWidth="1"
            />
            <circle
              cx="360"
              cy="40"
              r="100"
              stroke="#E6C667"
              strokeOpacity="0.18"
              strokeWidth="1"
            />
            <circle
              cx="360"
              cy="40"
              r="60"
              fill="#2DB5E8"
              fillOpacity="0.35"
              stroke="#FFFFFF"
              strokeOpacity="0.1"
              strokeWidth="1"
            />
            <path
              d="M210 240C250 175 315 150 400 142"
              stroke="#FFFFFF"
              strokeOpacity="0.07"
              strokeWidth="1"
            />
          </svg>

          <div className="relative z-10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm font-medium text-white/85">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FFFFFF] text-[#1B9ED0]">
                <Wallet className="h-4 w-4" aria-hidden="true" />
              </span>
              <span>Total Contributions</span>
            </div>

            <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold text-white">
              NGN (₦)
            </span>
          </div>

          <div className="relative z-10 space-y-3">
            <div className="flex items-center gap-3">
              <p className="text-3xl sm:text-4xl font-semibold tracking-tight text-white tabular-nums">
                {hideBalance ? "••••••••" : heroDisplayAmount}
              </p>
              <button
                type="button"
                onClick={() => setHideBalance((prev) => !prev)}
                aria-label={hideBalance ? "Show balance" : "Hide balance"}
                className="rounded-full border border-white/20 bg-white/10 p-1.5 text-white/80 hover:bg-white/20 hover:text-white transition-colors"
              >
                {hideBalance ? (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>

            <p className="text-xs text-white/75">
              Verified donations ledger total ({verifiedDonations.length}{" "}
              {verifiedDonations.length === 1 ? "donation" : "donations"})
            </p>
          </div>

          {/* 3 Pill Quick Actions */}
          <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => onNavigateView("donations")}
              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#2DB5E8] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1B9ED0] transition-colors"
            >
              <ArrowDownLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>View Donations</span>
            </button>
            <button
              type="button"
              onClick={onOpenNewProject}
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/20 transition-colors"
            >
              <Plus className="h-3.5 w-3.5 text-white/90" aria-hidden="true" />
              <span>New Project</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateView("content")}
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/20 transition-colors"
            >
              <Mail className="h-3.5 w-3.5 text-white/90" aria-hidden="true" />
              <span>Contact Inbox</span>
            </button>
          </div>
        </div>

        {/* Row 1 Right: 2x2 Static Admin Bento Cards (Same Height as Total Contributions) */}
        <div className="lg:col-span-6 h-full grid grid-cols-1 sm:grid-cols-2 sm:grid-rows-2 gap-3">
          {/* Mini Card 1: Registered Donors */}
          <div
            data-admin-card
            className="h-full rounded-2xl border border-[#DCE3EC] bg-[#FFFFFF] p-4 flex flex-col justify-between gap-2.5"
          >
            <div className="flex items-center gap-2.5 text-xs font-medium text-[#475569]">
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#DCE3EC] bg-[#FFFFFF] text-[#2DB5E8]">
                <Users className="h-4 w-4" aria-hidden="true" />
              </span>
              <span>Registered Donors</span>
            </div>
            <p className="text-2xl font-semibold tracking-tight text-[#0F172A] tabular-nums">
              {uniqueDonorsCount} {uniqueDonorsCount === 1 ? "Donor" : "Donors"}
            </p>
            <p className="text-[11px] text-[#475569]">
              Avg donation:{" "}
              <span className="font-semibold text-[#2DB5E8] tabular-nums">
                ₦{averageGiftNgn.toLocaleString()}
              </span>
            </p>
          </div>

          {/* Mini Card 2: Contact Messages Count */}
          <div
            data-admin-card
            className="h-full rounded-2xl border border-[#DCE3EC] bg-[#FFFFFF] p-4 flex flex-col justify-between gap-2.5"
          >
            <div className="flex items-center gap-2.5 text-xs font-medium text-[#475569]">
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#DCE3EC] bg-[#FFFFFF] text-[#2DB5E8]">
                <Mail className="h-4 w-4" aria-hidden="true" />
              </span>
              <span>Contact Messages</span>
            </div>
            <p className="text-2xl font-semibold tracking-tight text-[#0F172A] tabular-nums">
              {inquiries.length}{" "}
              {inquiries.length === 1 ? "Message" : "Messages"}
            </p>
            <p className="text-[11px] text-[#475569] tabular-nums">
              <span className="font-semibold text-[#2DB5E8]">
                {unreadMessagesCount} unread
              </span>
              {" · "}
              {repliedMessagesCount} replied
            </p>
          </div>

          {/* Mini Card 3: Live Projects (Published vs Draft Projects) */}
          <div
            data-admin-card
            className="h-full rounded-2xl border border-[#DCE3EC] bg-[#FFFFFF] p-4 flex flex-col justify-between gap-2.5"
          >
            <div className="flex items-center gap-2.5 text-xs font-medium text-[#475569]">
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#DCE3EC] bg-[#FFFFFF] text-[#2DB5E8]">
                <FolderKanban className="h-4 w-4" aria-hidden="true" />
              </span>
              <span>Live Projects</span>
            </div>
            <p className="text-2xl font-semibold tracking-tight text-[#0F172A] tabular-nums">
              {publishedProjectsCount} Published
            </p>
            <p className="text-[11px] text-[#475569]">
              <span className="font-semibold text-[#2DB5E8]">
                {publishedPercent}% live
              </span>
              {" · "}
              {draftProjectsCount} {draftProjectsCount === 1 ? "draft" : "drafts"}
            </p>
          </div>

          {/* Mini Card 4: Completed Projects */}
          <div
            data-admin-card
            className="h-full rounded-2xl border border-[#DCE3EC] bg-[#FFFFFF] p-4 flex flex-col justify-between gap-2.5"
          >
            <div className="flex items-center gap-2.5 text-xs font-medium text-[#475569]">
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#DCE3EC] bg-[#FFFFFF] text-[#2DB5E8]">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              </span>
              <span>Completed Projects</span>
            </div>
            <p className="text-2xl font-semibold tracking-tight text-[#0F172A] tabular-nums">
              {completedProjectsCount} Completed
            </p>
            <p className="text-[11px] text-[#475569] tabular-nums">
              <span className="font-semibold text-[#2DB5E8]">
                {inProgressProjectsCount} in progress
              </span>{" "}
              of {projects.length} total
            </p>
          </div>
        </div>

        {/* Row 2 Left: Giving Overview Bar Chart */}
        <div
          data-admin-card
          className="lg:col-span-6 h-full rounded-2xl border border-[#DCE3EC] bg-[#FFFFFF] p-6 flex flex-col justify-between gap-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-[#475569]">
                Donations Overview
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-2.5">
                <p className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#0F172A] tabular-nums">
                  ₦{donationsChartTotal.toLocaleString()}
                </p>
                <span className="text-xs text-[#475569]">
                  {periodDonations.length}{" "}
                  {periodDonations.length === 1 ? "donation" : "donations"} (
                  {flowPeriod === "Monthly"
                    ? `${MONTH_LABELS[currentMonthIdx]} ${currentYear}`
                    : flowPeriod === "Annually"
                      ? currentYear
                      : "all time"}
                  )
                </span>
              </div>
            </div>

            <div className="inline-flex rounded-full border border-[#DCE3EC] bg-[#FAF8F3] p-0.5">
              {(["Monthly", "Annually", "All Time"] as const).map((period) => (
                <button
                  key={period}
                  type="button"
                  aria-pressed={flowPeriod === period}
                  onClick={() => {
                    setFlowPeriod(period);
                    setHoveredBarIdx(null);
                  }}
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                    flowPeriod === period
                      ? "bg-[#2DB5E8] text-white"
                      : "text-[#475569] hover:text-[#0F172A]"
                  }`}
                >
                  {period}
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Hover Bar Chart (4 Weeks for Monthly, 12 Months for Annually/All Time) */}
          <div
            onMouseLeave={() => setHoveredBarIdx(null)}
            className={`grid gap-1.5 sm:gap-2.5 items-end h-48 pt-8 ${
              flowPeriod === "Monthly" ? "grid-cols-4" : "grid-cols-12"
            }`}
          >
            {chartBars.map((bar) => (
              <div
                key={bar.label}
                onMouseEnter={() => setHoveredBarIdx(bar.idx)}
                className="flex flex-col items-center justify-end h-full gap-2 group relative cursor-default"
              >
                {bar.active && (
                  <div className="hidden sm:flex items-center gap-1 absolute -top-2 z-10 rounded-full bg-[#111214] px-2.5 py-0.5 text-[10px] font-semibold text-white whitespace-nowrap tabular-nums">
                    <span>{bar.label}:</span>
                    <span>₦{bar.rawAmount.toLocaleString()}</span>
                    <span className="text-white/75">({bar.count})</span>
                  </div>
                )}
                <div
                  data-admin-bar
                  className={`w-full rounded-t-md border transition-colors ${
                    bar.active
                      ? "border-[#2DB5E8] bg-[#2DB5E8]"
                      : bar.rawAmount > 0
                        ? "border-[#2DB5E8]/40 bg-[#2DB5E8]/25 group-hover:border-[#2DB5E8]"
                        : "border-[#DCE3EC] bg-[#F4F7FA] group-hover:border-[#2DB5E8]/40"
                  }`}
                  style={{ height: `${bar.height}%` }}
                  title={`${bar.label}: ₦${bar.rawAmount.toLocaleString()} (${bar.count} ${bar.count === 1 ? "donation" : "donations"})`}
                />
                <span
                  className={`text-[10px] sm:text-[11px] font-medium ${
                    bar.active
                      ? "text-[#2DB5E8] font-semibold"
                      : "text-[#475569]"
                  }`}
                >
                  {bar.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Row 2 Right: White Full-Card Auto-Sliding Projects Carousel */}
        <div
          data-admin-card
          onMouseEnter={() => setCarouselPaused(true)}
          onMouseLeave={() => setCarouselPaused(false)}
          className="lg:col-span-6 h-full rounded-2xl border border-[#DCE3EC] bg-[#FFFFFF] overflow-hidden flex flex-col justify-between"
        >
          {projects.length > 0 ? (
            <>
              <div className="relative w-full flex-1 overflow-hidden">
                <div
                  onTransitionEnd={() => {
                    if (
                      projects.length > 1 &&
                      safeCarouselIndex === projects.length
                    ) {
                      setCarouselTransition(false);
                      setCarouselIndex(0);
                      window.requestAnimationFrame(() => {
                        window.requestAnimationFrame(() => {
                          setCarouselTransition(true);
                        });
                      });
                    }
                  }}
                  className={`flex h-full ${
                    carouselTransition
                      ? "transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
                      : ""
                  }`}
                  style={{
                    transform: `translateX(-${safeCarouselIndex * 100}%)`,
                  }}
                >
                  {carouselSlides.map((proj, slideIdx) => {
                    const pct =
                      proj.targetNgn > 0
                        ? Math.min(
                            100,
                            Math.round((proj.raisedNgn / proj.targetNgn) * 100)
                          )
                        : 0;
                    return (
                      <div
                        key={`${proj.id}-${slideIdx}`}
                        className="w-full shrink-0 flex flex-col justify-between bg-[#FFFFFF]"
                      >
                        <div className="relative h-40 sm:h-44 w-full overflow-hidden border-b border-[#DCE3EC] bg-[#FAF8F3]">
                          {proj.thumbnail ? (
                            <Image
                              src={proj.thumbnail}
                              alt={proj.title}
                              width={800}
                              height={420}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="h-full w-full flex items-center justify-center bg-[#F4F7FA] text-xs font-medium text-[#475569]">
                              No project image uploaded
                            </div>
                          )}

                          {projects.length > 1 && (
                            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 rounded-full bg-[#0F172A]/45 px-2.5 py-1.5">
                              {projects.map((dotProj, idx) => {
                                const isCurrent = idx === activeDotIndex;
                                return (
                                  <button
                                    key={dotProj.id}
                                    type="button"
                                    aria-label={`Show project ${idx + 1}: ${dotProj.title}`}
                                    onClick={() => {
                                      setCarouselTransition(true);
                                      setCarouselIndex(idx);
                                    }}
                                    className={`h-1.5 rounded-full transition-all duration-300 ${
                                      isCurrent
                                        ? "w-5 bg-[#FFFFFF]"
                                        : "w-1.5 bg-[#FFFFFF]/55 hover:bg-[#FFFFFF]/80"
                                    }`}
                                  />
                                );
                              })}
                            </div>
                          )}
                        </div>

                        <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                          <div className="space-y-1.5">
                            <p className="text-[11px] font-medium text-[#475569]">
                              <span className="text-[#2DB5E8] font-semibold">
                                {proj.category}
                              </span>
                              {" · "}
                              <span>{proj.status}</span>
                            </p>
                            <h2 className="text-base sm:text-lg font-semibold text-[#0F172A] leading-snug">
                              {proj.title}
                            </h2>
                            <p className="text-xs sm:text-sm leading-relaxed text-[#475569] line-clamp-3">
                              {proj.description || proj.summary}
                            </p>
                          </div>

                          <div className="space-y-1.5 pt-2 border-t border-[#DCE3EC]">
                            <div className="flex items-center justify-between text-xs tabular-nums">
                              <span className="text-[#475569]">
                                Raised{" "}
                                <strong className="text-[#0F172A]">
                                  ₦{proj.raisedNgn.toLocaleString()}
                                </strong>{" "}
                                of ₦{proj.targetNgn.toLocaleString()}
                              </span>
                              <span className="font-semibold text-[#2DB5E8]">
                                {pct}%
                              </span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F4F7FA]">
                              <div
                                className="h-full rounded-full bg-[#2DB5E8]"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            <div className="p-8 flex-1 flex flex-col items-center justify-center text-center gap-3">
              <FolderKanban
                className="h-7 w-7 text-[#475569]"
                aria-hidden="true"
              />
              <p className="text-sm font-medium text-[#475569]">
                No projects yet.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Recent Donations & Transfers Table */}
      <div className="rounded-2xl border border-[#DCE3EC] bg-[#FFFFFF] overflow-hidden">
        <div className="border-b border-[#DCE3EC] px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h2 className="text-base sm:text-lg font-semibold text-[#0F172A]">
            Recent Donations &amp; Transfers
          </h2>

          <div className="flex items-center gap-2.5">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#475569]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={tableSearch}
                onChange={(e) => setTableSearch(e.target.value)}
                placeholder="Search donor or ref..."
                aria-label="Search recent donations"
                className="rounded-full border border-[#DCE3EC] bg-[#FAF8F3] pl-8 pr-3.5 py-1.5 text-xs sm:text-sm text-[#0F172A] placeholder:text-[#475569] focus:border-[#2DB5E8] focus:bg-[#FFFFFF] focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => onNavigateView("donations")}
              className="inline-flex items-center gap-1 rounded-full border border-[#DCE3EC] bg-[#FFFFFF] px-3.5 py-1.5 text-xs font-semibold text-[#0F172A] hover:border-[#2DB5E8]"
            >
              <span>View Donations</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#DCE3EC] bg-[#F4F7FA] text-xs font-semibold uppercase tracking-wider text-[#475569]">
              <tr>
                <th className="px-6 py-3.5">Donor</th>
                <th className="px-6 py-3.5">Ref ID</th>
                <th className="px-6 py-3.5">Date</th>
                <th className="px-6 py-3.5">Channel</th>
                <th className="px-6 py-3.5 text-right">Amount</th>
                <th className="px-6 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE3EC]">
              {filteredDonations.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-10 text-center text-sm text-[#475569]"
                  >
                    No donations have been sent yet. Donations submitted from the
                    public portal will appear here automatically.
                  </td>
                </tr>
              ) : (
                filteredDonations.map((d) => (
                  <tr key={d.id} className="hover:bg-[#FAF8F3]/80">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#DCE3EC] bg-[#F4F7FA] text-xs font-bold text-[#2DB5E8]">
                          {d.donorName.charAt(0).toUpperCase()}
                        </span>
                        <div>
                          <p className="font-medium text-[#0F172A]">
                            {d.donorName}
                          </p>
                          <p className="text-xs text-[#475569] max-w-[200px] truncate">
                            {d.projectTitle}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 font-mono text-xs text-[#475569] whitespace-nowrap">
                      {d.id}
                    </td>
                    <td className="px-6 py-4 text-xs sm:text-sm text-[#475569] whitespace-nowrap">
                      {d.date}
                    </td>
                    <td className="px-6 py-4 text-xs sm:text-sm text-[#475569] whitespace-nowrap">
                      {d.channel}
                    </td>
                    <td className="px-6 py-4 text-right font-semibold text-[#0F172A] tabular-nums whitespace-nowrap">
                      {d.currency === "NGN" ? "₦" : "$"}
                      {d.amount.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-right whitespace-nowrap">
                      {d.status === "Pending Verification" ? (
                        <button
                          type="button"
                          onClick={() => onVerifyDonation(d.id)}
                          className="inline-flex items-center gap-1 rounded-full bg-[#2DB5E8] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1B9ED0]"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Verify</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onSendReceipt(d.id)}
                          className="inline-flex items-center gap-1 rounded-full border border-[#DCE3EC] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:border-[#2DB5E8]"
                        >
                          <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{d.receiptSent ? "Sent" : "Receipt"}</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
