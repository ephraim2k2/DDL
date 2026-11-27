"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import {
  getServerProjects,
  getStoredProjects,
  subscribePortalStore,
} from "@/lib/adminStore";

interface SliderProject {
  id: string;
  title: string;
  category: string;
  summary?: string;
  targetNgn: number;
  raisedNgn: number;
  thumbnail: string;
}

interface HeroSectionProps {
  onDonateClick?: () => void;
  onSelectProjectForDonation?: (projectId: string) => void;
}

interface HeroStorySlide {
  id: string;
  accent: string;
  headline: string;
  subtitle: string;
}

const HERO_STORY_SLIDES: HeroStorySlide[] = [
  {
    id: "together",
    accent: "Together, We",
    headline: "Can Change Lives.",
    subtitle:
      "One act of love can feed a child, heal a mother, and restore a family's hope.",
  },
  {
    id: "small-gift",
    accent: "₦1,000 Is Not Too Small",
    headline: "to Donate.",
    subtitle:
      "What feels small to you can put a warm meal in a child's hands or bring medicine to a rural clinic today.",
  },
  {
    id: "miracle",
    accent: "Your Kindness",
    headline: "Is Someone's Miracle.",
    subtitle:
      "Behind every school desk, hospital bed, and clean well is a compassionate heart who chose to care.",
  },
];

export function HeroSection({
  onDonateClick,
  onSelectProjectForDonation,
}: HeroSectionProps) {
  const fallbackProjects = useSyncExternalStore(
    subscribePortalStore,
    getStoredProjects,
    getServerProjects
  );
  const [apiProjects, setApiProjects] = useState<SliderProject[] | null>(null);
  const [heroIdx, setHeroIdx] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);
  const [slideIdx, setSlideIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadProjects() {
      try {
        const res = await fetch("/api/projects?publishedOnly=true");
        if (!res.ok || !active) return;
        const data = (await res.json()) as { projects?: SliderProject[] };
        if (data.projects && data.projects.length > 0 && active) {
          setApiProjects(data.projects);
        }
      } catch {
        // Retain fallback projects on network error
      }
    }
    loadProjects();
    return () => {
      active = false;
    };
  }, []);

  const slides: SliderProject[] =
    apiProjects ??
    fallbackProjects.map((p) => ({
      id: p.id,
      title: p.title,
      category: p.category,
      summary: p.description,
      targetNgn: Number(p.targetDisplay.replace(/[^0-9]/g, "")) || 1000000,
      raisedNgn: Number(p.raisedDisplay.replace(/[^0-9]/g, "")) || 0,
      thumbnail: p.imageUrl || "/images/ddl-hero-children.jpg",
    }));

  const safeIdx = slides.length > 0 ? slideIdx % slides.length : 0;
  const currentSlide = slides[safeIdx];

  useEffect(() => {
    if (heroPaused) return;
    const timer = setInterval(() => {
      setHeroIdx((prev) => (prev + 1) % HERO_STORY_SLIDES.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [heroPaused]);

  useEffect(() => {
    if (paused || slides.length <= 1) return;
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [paused, slides.length]);

  const progressPct =
    currentSlide && currentSlide.targetNgn > 0
      ? Math.min(
          100,
          Math.round((currentSlide.raisedNgn / currentSlide.targetNgn) * 100)
        )
      : 0;

  return (
    <section id="home" className="bg-[#111214] text-white">
      <div className="mx-auto max-w-7xl grid grid-cols-1 lg:grid-cols-12 lg:min-h-[500px]">
        {/* Left 50%: Moody Documentary Photo + Emotional Rotating Headline */}
        <div
          onMouseEnter={() => setHeroPaused(true)}
          onMouseLeave={() => setHeroPaused(false)}
          className="lg:col-span-6 relative min-h-[360px] lg:min-h-0 flex flex-col justify-between p-6 sm:p-8 lg:p-10 overflow-hidden"
        >
          <Image
            src="/images/ddl-hero-community.jpg"
            alt="Smiling Nigerian women holding clean water filtration buckets provided through Daughters of Divine Love outreach"
            fill
            priority
            data-gsap="hero-ken-burns"
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-cover object-center grayscale contrast-110 opacity-45 will-change-transform"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111214] via-[#111214]/60 to-[#111214]/40"
          />

          <div className="relative z-10 flex items-center justify-between gap-4">
            <p
              data-gsap="hero-stagger"
              className="text-xs font-semibold uppercase tracking-[0.16em] text-white/70"
            >
              Founded July 16, 1969 • Pontifical Congregation
            </p>
            <div className="flex items-center gap-1.5" role="tablist" aria-label="Mission story slides">
              {HERO_STORY_SLIDES.map((story, idx) => (
                <button
                  key={story.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === heroIdx}
                  aria-label={`Show slide ${idx + 1}: ${story.accent} ${story.headline}`}
                  onClick={() => setHeroIdx(idx)}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === heroIdx
                      ? "w-6 bg-[#2DB5E8]"
                      : "w-2 bg-white/35 hover:bg-white/60"
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="relative z-10 mt-auto space-y-4 pt-8">
            <div data-gsap="hero-stagger" className="grid grid-cols-1">
              {HERO_STORY_SLIDES.map((story, idx) => {
                const isActive = idx === heroIdx;
                const HeadingTag = isActive ? "h1" : "p";
                return (
                  <div
                    key={story.id}
                    aria-hidden={!isActive}
                    className={`[grid-area:1/1] space-y-3 transition-[opacity,transform] duration-700 ease-out will-change-[opacity,transform] ${
                      isActive
                        ? "opacity-100 translate-y-0"
                        : "opacity-0 translate-y-2 pointer-events-none select-none"
                    }`}
                  >
                    <HeadingTag className="text-3xl sm:text-4xl lg:text-[2.85rem] font-bold leading-[1.08] tracking-tight text-white">
                      <span className="text-[#2DB5E8]">{story.accent}</span>
                      <br />
                      {story.headline}
                    </HeadingTag>

                    <p className="max-w-md text-sm sm:text-base leading-relaxed text-white/85">
                      {story.subtitle}
                    </p>
                  </div>
                );
              })}
            </div>

            <div data-gsap="hero-stagger" className="pt-1 flex flex-wrap items-center gap-3">
              {onDonateClick ? (
                <button
                  type="button"
                  onClick={onDonateClick}
                  className="inline-flex items-center gap-2 rounded-full bg-[#2DB5E8] px-5 py-2.5 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#1B9ED0]"
                >
                  <span>Donate Now</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : (
                <a
                  href="#donate"
                  className="inline-flex items-center gap-2 rounded-full bg-[#2DB5E8] px-5 py-2.5 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#1B9ED0]"
                >
                  <span>Donate Now</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
              )}
              <a
                href="#heritage"
                className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/5 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-white/15"
              >
                <span>Explore Our History</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>

        {/* Right 50%: DDL Logo Blue Panel + Editorial Project Showcase */}
        <div className="lg:col-span-6 bg-[#004080] p-5 sm:p-6 lg:p-7 flex flex-col justify-between gap-3 text-white">
          <div className="flex items-center justify-between gap-4 border-b border-white/15 pb-3">
            <span className="text-xs font-semibold uppercase tracking-[0.14em] text-white/80">
              Active Missions
            </span>
            {slides.length > 1 && (
              <div className="flex items-center gap-3">
                <span className="text-xs font-medium text-white/70 tabular-nums">
                  {safeIdx + 1} / {slides.length}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      setSlideIdx(
                        (prev) => (prev - 1 + slides.length) % slides.length
                      )
                    }
                    aria-label="Previous project"
                    className="flex h-7 w-7 items-center justify-center rounded-md border border-white/20 text-white/85 hover:bg-white/10 hover:text-white transition-colors"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSlideIdx((prev) => (prev + 1) % slides.length)
                    }
                    aria-label="Next project"
                    className="flex h-7 w-7 items-center justify-center rounded-md border border-white/20 text-white/85 hover:bg-white/10 hover:text-white transition-colors"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {currentSlide && (
            <div
              data-gsap="hero-stagger"
              onMouseEnter={() => setPaused(true)}
              onMouseLeave={() => setPaused(false)}
              className="flex flex-1 flex-col gap-4"
            >
              <div className="relative h-[200px] sm:h-[230px] lg:h-[240px] w-full overflow-hidden rounded-xl bg-[#002B5C]">
                {slides.map((slide, idx) => {
                  const isActive = idx === safeIdx;
                  return (
                    <Image
                      key={slide.id}
                      src={slide.thumbnail || "/images/ddl-hero-children.jpg"}
                      alt={slide.title}
                      fill
                      priority={idx === 0}
                      loading={idx === 0 ? "eager" : "lazy"}
                      aria-hidden={!isActive}
                      sizes="(min-width: 1024px) 42vw, 100vw"
                      className={`object-cover object-top transition-[opacity,transform] duration-700 ease-out will-change-transform ${
                        isActive
                          ? "z-10 opacity-100 scale-100"
                          : "z-0 opacity-0 scale-[1.03] pointer-events-none"
                      }`}
                    />
                  );
                })}
              </div>

              <div key={currentSlide.id} className="ddl-slide-enter space-y-1.5">
                <h2 className="truncate text-lg sm:text-xl font-bold leading-snug text-white">
                  {currentSlide.title}
                </h2>
                <p className="min-h-[2.75em] text-xs sm:text-sm leading-snug text-white/80 line-clamp-2">
                  {currentSlide.summary || ""}
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-white/75 tabular-nums">
                  <span>
                    ₦{currentSlide.raisedNgn.toLocaleString()} raised of ₦
                    {currentSlide.targetNgn.toLocaleString()}
                  </span>
                  <span className="font-semibold text-white">
                    {progressPct}% funded
                  </span>
                </div>
                <div className="h-1 w-full overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full bg-[#2DB5E8] transition-all duration-500 ease-out"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    if (onSelectProjectForDonation) {
                      onSelectProjectForDonation(currentSlide.id);
                    } else {
                      document
                        .getElementById("donate")
                        ?.scrollIntoView({ behavior: "smooth" });
                    }
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#2DB5E8] px-6 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#1B9ED0] transition-colors"
                >
                  <span>Support This Cause</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <a
                  href="#projects"
                  className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-white/85 hover:text-white transition-colors"
                >
                  <span>All Ministry Projects</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between border-t border-white/15 pt-3.5 text-xs text-white/65">
            <span>Development Office, Nigeria</span>
            <span>12 Regions · 15 Nations</span>
          </div>
        </div>
      </div>
    </section>
  );
}
