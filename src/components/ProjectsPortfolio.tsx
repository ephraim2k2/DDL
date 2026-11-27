"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import {
  PROJECT_CATEGORIES,
  type ProjectCategory,
  type ProjectItem,
} from "@/data/ddlData";
import {
  getServerProjects,
  getStoredProjects,
  subscribePortalStore,
} from "@/lib/adminStore";
import { ArrowUpRight, MapPin } from "lucide-react";

interface ApiProject {
  id: string;
  title: string;
  category: Exclude<ProjectCategory, "All">;
  summary: string;
  description: string;
  targetNgn: number;
  raisedNgn: number;
  status: "Published" | "Draft";
  thumbnail: string;
}

interface ProjectsPortfolioProps {
  onSelectProjectForDonation: (projectId: string) => void;
}

export function ProjectsPortfolio({
  onSelectProjectForDonation,
}: ProjectsPortfolioProps) {
  const [selectedCategory, setSelectedCategory] =
    useState<ProjectCategory>("All");
  const fallbackProjects = useSyncExternalStore(
    subscribePortalStore,
    getStoredProjects,
    getServerProjects
  );
  const [apiProjects, setApiProjects] = useState<ProjectItem[] | null>(null);
  const [apiCategories, setApiCategories] = useState<string[] | null>(null);

  useEffect(() => {
    let active = true;
    async function loadProjects() {
      try {
        const [res, portalRes] = await Promise.all([
          fetch("/api/projects?publishedOnly=true"),
          fetch("/api/portal"),
        ]);
        if (portalRes.ok && active) {
          const pData = (await portalRes.json()) as { categories?: string[] };
          if (Array.isArray(pData.categories) && pData.categories.length > 0) {
            setApiCategories(pData.categories);
          }
        }
        if (!res.ok || !active) return;
        const data = (await res.json()) as { projects?: ApiProject[] };
        if (!data.projects || !active) return;

        const mapped: ProjectItem[] = data.projects.map((p) => {
          const fallbackMatch = fallbackProjects.find((f) => f.id === p.id);
          const targetDisplay =
            fallbackMatch?.targetDisplay ??
            `₦${p.targetNgn.toLocaleString()}`;
          const raisedDisplay =
            fallbackMatch?.raisedDisplay ??
            `₦${p.raisedNgn.toLocaleString()}`;
          const progressPercent =
            p.targetNgn > 0
              ? Math.min(100, Math.round((p.raisedNgn / p.targetNgn) * 100))
              : fallbackMatch?.progressPercent ?? 0;

          return {
            id: p.id,
            category: p.category,
            title: p.title,
            location:
              fallbackMatch?.location ?? "Nigeria & International Missions",
            description: p.summary || p.description,
            targetDisplay,
            raisedDisplay,
            progressPercent,
            imageUrl: p.thumbnail || fallbackMatch?.imageUrl,
            imageAlt: fallbackMatch?.imageAlt ?? p.title,
          };
        });
        setApiProjects(mapped);
      } catch {
        // Retain fallback projects on network error
      }
    }
    loadProjects();
    return () => {
      active = false;
    };
  }, [fallbackProjects]);

  const projects = apiProjects ?? fallbackProjects;

  const filteredProjects =
    selectedCategory === "All"
      ? projects
      : projects.filter((p) => p.category === selectedCategory);

  return (
    <section
      id="projects"
      aria-labelledby="projects-heading"
      className="border-b border-[#E5E7EB] bg-[#F7F7F4] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mx-auto text-center space-y-2 mb-8">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#004080]">
            Impact in Action
          </p>
          <h2
            id="projects-heading"
            className="text-3xl sm:text-4xl font-bold tracking-tight text-[#111214]"
          >
            Transforming Lives Across Core Ministries
          </h2>
          <p className="text-sm sm:text-base leading-relaxed text-[#525866]">
            Explore active initiatives coordinated by the DDL Development
            Office, Nigeria. Select any category below to filter projects.
          </p>
        </div>

        {/* Category Filter Tabs */}
        <div
          role="group"
          aria-label="Filter projects by ministry category"
          className="flex flex-wrap justify-center gap-2 pb-8 border-b border-[#E5E7EB]"
        >
          {["All", ...(apiCategories ?? PROJECT_CATEGORIES.filter((c) => c !== "All"))].map((category) => {
            const isActive = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                aria-pressed={isActive}
                onClick={() => setSelectedCategory(category)}
                className={`rounded-full border px-4 py-2 text-xs sm:text-sm font-medium transition-colors ${
                  isActive
                    ? "border-[#111214] bg-[#111214] text-white"
                    : "border-[#E5E7EB] bg-[#FFFFFF] text-[#525866] hover:border-[#004080] hover:text-[#111214]"
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {/* Project Cards Grid */}
        <div
          data-gsap="stagger-group"
          className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3"
        >
          {filteredProjects.map((project) => (
            <article
              key={project.id}
              data-gsap="stagger-item"
              className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] transition-colors hover:border-[#004080]"
            >
              <div>
                {project.imageUrl && (
                  <div className="aspect-[16/10] w-full overflow-hidden border-b border-[#E5E7EB]">
                    <Image
                      src={project.imageUrl}
                      alt={project.imageAlt ?? project.title}
                      width={800}
                      height={500}
                      className="h-full w-full object-cover"
                    />
                  </div>
                )}

                <div className="p-6 pb-0">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#004080]">
                    {project.category}
                  </p>

                  <h3 className="mt-2 text-lg font-bold leading-snug tracking-tight text-[#111214]">
                    {project.title}
                  </h3>

                  <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-[#525866]">
                    <MapPin
                      className="h-3.5 w-3.5 shrink-0 text-[#004080]"
                      aria-hidden="true"
                    />
                    <span>{project.location}</span>
                  </p>

                  <p className="mt-3 text-sm leading-relaxed text-[#525866]">
                    {project.description}
                  </p>
                </div>
              </div>

              <div className="p-6 pt-5 space-y-4">
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-semibold tabular-nums">
                    <span className="text-[#111214]">
                      Raised: {project.raisedDisplay}
                    </span>
                    <span className="text-[#525866]">
                      Goal: {project.targetDisplay}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E5E7EB]">
                    <div
                      className="h-full rounded-full bg-[#004080]"
                      style={{ width: `${project.progressPercent}%` }}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectProjectForDonation(project.id)}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#2DB5E8] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#1B9ED0] transition-colors"
                >
                  <span>Donate Now</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
