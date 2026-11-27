"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { type ProjectCategory } from "@/data/ddlData";
import type { AdminProject } from "./adminMockData";
import {
  CheckCircle2,
  ChevronDown,
  Edit3,
  ImageIcon,
  Plus,
  Search,
  Trash2,
  Upload,
} from "lucide-react";

interface ProjectsManagerViewProps {
  projects: AdminProject[];
  categories: string[];
  onAddCategory: (name: string) => Promise<void> | void;
  onDeleteCategory: (name: string) => Promise<void> | void;
  onOpenNewDrawer: () => void;
  onEditProject: (project: AdminProject) => void;
  onToggleStatus: (id: string) => void;
  onToggleCompleted: (id: string) => void;
  onDeleteProject: (project: AdminProject) => void;
}

export function ProjectsManagerView({
  projects,
  categories,
  onAddCategory,
  onDeleteCategory,
  onOpenNewDrawer,
  onEditProject,
  onToggleStatus,
  onToggleCompleted,
  onDeleteProject,
}: ProjectsManagerViewProps) {
  const [categoryFilter, setCategoryFilter] = useState<ProjectCategory>("All");
  const [addingCat, setAddingCat] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [confirmingDeleteCat, setConfirmingDeleteCat] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 10;
  const [openMenu, setOpenMenu] = useState<{
    id: string;
    top: number;
    right: number;
    openUp: boolean;
  } | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!openMenu) return;
    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (menuRef.current?.contains(target)) return;
      if (target?.closest("[data-action-menu-trigger]")) return;
      setOpenMenu(null);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenMenu(null);
    };
    const handleScrollOrResize = () => setOpenMenu(null);

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("scroll", handleScrollOrResize, true);
    window.addEventListener("resize", handleScrollOrResize);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("scroll", handleScrollOrResize, true);
      window.removeEventListener("resize", handleScrollOrResize);
    };
  }, [openMenu]);

  const activeMenuProject = openMenu
    ? projects.find((p) => p.id === openMenu.id) ?? null
    : null;

  const filtered = projects.filter((p) => {
    const matchesCat =
      categoryFilter === "All" || p.category === categoryFilter;
    const matchesQuery =
      !searchQuery.trim() ||
      p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.summary.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesQuery;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const paginatedProjects = filtered.slice(startIdx, startIdx + PAGE_SIZE);

  return (
    <div className="space-y-6">
      {/* Filter & Search Bar */}
      <div className="rounded-lg border border-[#DCE3EC] bg-[#FFFFFF] p-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#475569]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search projects by title or summary..."
              aria-label="Search projects"
              className="w-full rounded-md border border-[#DCE3EC] bg-[#FFFFFF] pl-9 pr-3 py-2 text-sm text-[#0F172A] focus:border-[#2DB5E8] focus:bg-[#FFFFFF] focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={onOpenNewDrawer}
            className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#2DB5E8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1B9ED0] transition-colors"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New Project</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter projects by category"
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value as ProjectCategory);
              setConfirmingDeleteCat(false);
              setCurrentPage(1);
            }}
            className="rounded-md border border-[#DCE3EC] bg-[#FFFFFF] px-3 py-2 text-xs sm:text-sm font-semibold text-[#0F172A] focus:border-[#2DB5E8] focus:outline-none"
          >
            {["All", ...categories].map((cat) => (
              <option key={cat} value={cat}>
                {cat === "All" ? "All Categories" : cat}
              </option>
            ))}
          </select>

          {categoryFilter !== "All" && categories.length > 1 && (
            confirmingDeleteCat ? (
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={async () => {
                    const target = String(categoryFilter);
                    await onDeleteCategory(target);
                    setCategoryFilter("All");
                    setConfirmingDeleteCat(false);
                    setCurrentPage(1);
                  }}
                  className="rounded-md bg-red-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                >
                  Confirm Delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingDeleteCat(false)}
                  className="rounded-md border border-[#DCE3EC] bg-[#FFFFFF] px-2.5 py-1.5 text-xs text-[#475569] hover:text-[#0F172A]"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmingDeleteCat(true)}
                className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Delete Category</span>
              </button>
            )
          )}

          {addingCat ? (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const trimmed = newCatName.trim();
                if (!trimmed) return;
                await onAddCategory(trimmed);
                setNewCatName("");
                setAddingCat(false);
              }}
              className="inline-flex items-center gap-1.5"
            >
              <input
                type="text"
                autoFocus
                placeholder="New category name"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                className="w-44 rounded-md border border-[#2DB5E8] bg-[#FFFFFF] px-2.5 py-1 text-xs text-[#0F172A] focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-md bg-[#2DB5E8] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#1B9ED0]"
              >
                Add
              </button>
              <button
                type="button"
                onClick={() => {
                  setAddingCat(false);
                  setNewCatName("");
                }}
                className="rounded-md border border-[#DCE3EC] bg-[#FFFFFF] px-2 py-1 text-xs text-[#475569] hover:text-[#0F172A]"
              >
                Cancel
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setAddingCat(true)}
              className="inline-flex items-center gap-1 rounded-md border border-dashed border-[#2DB5E8]/50 bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#2DB5E8] hover:border-[#2DB5E8] transition-colors"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>New Category</span>
            </button>
          )}
        </div>
      </div>

      {/* Projects Table */}
      <div className="rounded-lg border border-[#DCE3EC] bg-[#FFFFFF] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#DCE3EC] bg-[#FFFFFF] text-xs font-semibold uppercase tracking-wider text-[#475569]">
              <tr>
                <th className="px-5 py-3.5">Project</th>
                <th className="px-5 py-3.5">Category</th>
                <th className="px-5 py-3.5">Funding Progress (NGN)</th>
                <th className="px-5 py-3.5">Visibility</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE3EC]">
              {paginatedProjects.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-10 text-center text-sm text-[#475569]"
                  >
                    No projects match your current filter.
                  </td>
                </tr>
              ) : (
                paginatedProjects.map((project) => {
                const pct =
                  project.targetNgn > 0
                    ? Math.min(
                        100,
                        Math.round((project.raisedNgn / project.targetNgn) * 100)
                      )
                    : 0;
                return (
                  <tr key={project.id} className="hover:bg-[#FFFFFF]/60">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3.5">
                        <div className="h-12 w-16 shrink-0 overflow-hidden rounded-md border border-[#DCE3EC] bg-[#F4F7FA] flex items-center justify-center">
                          {project.thumbnail ? (
                            <Image
                              src={project.thumbnail}
                              alt={project.title}
                              width={120}
                              height={90}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <ImageIcon
                              className="h-4 w-4 text-[#475569]"
                              aria-hidden="true"
                            />
                          )}
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-semibold text-[#0F172A]">
                              {project.title}
                            </p>
                            {(project.completed || pct >= 100) && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                                <CheckCircle2
                                  className="h-3 w-3"
                                  aria-hidden="true"
                                />
                                Completed
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#475569] max-w-sm truncate">
                            {project.summary}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span className="inline-block rounded-md border border-[#DCE3EC] bg-[#F4F7FA] px-2.5 py-1 text-[11px] font-medium text-[#2DB5E8]">
                        {project.category}
                      </span>
                    </td>
                    <td className="px-5 py-4 min-w-[210px]">
                      <div className="flex justify-between text-xs tabular-nums mb-1.5">
                        <span className="font-semibold text-[#0F172A]">
                          ₦{project.raisedNgn.toLocaleString()}
                        </span>
                        <span className="text-[#475569]">
                          / ₦{project.targetNgn.toLocaleString()} ({pct}%)
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-md border border-[#DCE3EC] bg-[#F4F7FA]">
                        <div
                          className="h-full bg-[#2DB5E8]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <button
                        type="button"
                        onClick={() => onToggleStatus(project.id)}
                        className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-medium ${
                          project.status === "Published"
                            ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                            : "bg-amber-50 text-amber-800 border-amber-200"
                        }`}
                      >
                        {project.status}
                      </button>
                    </td>
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        data-action-menu-trigger="true"
                        aria-haspopup="menu"
                        aria-expanded={openMenu?.id === project.id}
                        aria-label={`Actions for ${project.title}`}
                        onClick={(e) => {
                          if (openMenu?.id === project.id) {
                            setOpenMenu(null);
                            return;
                          }
                          const rect = e.currentTarget.getBoundingClientRect();
                          const openUp = rect.bottom + 148 > window.innerHeight;
                          setOpenMenu({
                            id: project.id,
                            top: openUp ? rect.top - 4 : rect.bottom + 4,
                            right: window.innerWidth - rect.right,
                            openUp,
                          });
                        }}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#DCE3EC] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:border-[#2DB5E8]"
                      >
                        <span>Actions</span>
                        <ChevronDown
                          className={`h-3.5 w-3.5 text-[#475569] transition-transform ${
                            openMenu?.id === project.id ? "rotate-180" : ""
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    </td>
                  </tr>
                );
              })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="border-t border-[#DCE3EC] px-5 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-[#FFFFFF]">
          <p className="text-xs text-[#475569] tabular-nums">
            Showing{" "}
            <span className="font-semibold text-[#0F172A]">
              {filtered.length === 0 ? 0 : startIdx + 1}
            </span>
            –
            <span className="font-semibold text-[#0F172A]">
              {Math.min(startIdx + PAGE_SIZE, filtered.length)}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-[#0F172A]">
              {filtered.length}
            </span>{" "}
            projects
          </p>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="rounded-full border border-[#DCE3EC] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:border-[#2DB5E8] disabled:opacity-45"
            >
              Previous
            </button>
            {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(
              (pageNum) => (
                <button
                  key={pageNum}
                  type="button"
                  aria-current={pageNum === safePage ? "page" : undefined}
                  onClick={() => setCurrentPage(pageNum)}
                  className={`h-7 min-w-[28px] rounded-full px-2 text-xs font-semibold tabular-nums transition-colors ${
                    pageNum === safePage
                      ? "bg-[#2DB5E8] text-white"
                      : "border border-[#DCE3EC] bg-[#FFFFFF] text-[#475569] hover:border-[#2DB5E8] hover:text-[#0F172A]"
                  }`}
                >
                  {pageNum}
                </button>
              )
            )}
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-full border border-[#DCE3EC] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:border-[#2DB5E8] disabled:opacity-45"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Fixed-position Row Actions Dropdown (avoids table overflow clipping) */}
      {openMenu && activeMenuProject && (
        <div
          ref={menuRef}
          role="menu"
          aria-label={`Actions for ${activeMenuProject.title}`}
          style={{
            top: openMenu.top,
            right: openMenu.right,
            transform: openMenu.openUp ? "translateY(-100%)" : undefined,
          }}
          className="fixed z-50 w-44 rounded-md border border-[#DCE3EC] bg-[#FFFFFF] py-1"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              const target = activeMenuProject;
              setOpenMenu(null);
              onEditProject(target);
            }}
            className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-[#0F172A] hover:bg-[#F4F7FA]"
          >
            <Edit3 className="h-3.5 w-3.5 text-[#475569]" aria-hidden="true" />
            <span>Edit Project</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              const target = activeMenuProject;
              setOpenMenu(null);
              onEditProject(target);
            }}
            className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-[#2DB5E8] hover:bg-[#F4F7FA]"
          >
            <Upload className="h-3.5 w-3.5 text-[#2DB5E8]" aria-hidden="true" />
            <span>Upload Media</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              const target = activeMenuProject;
              setOpenMenu(null);
              onToggleCompleted(target.id);
            }}
            className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-emerald-800 hover:bg-emerald-50"
          >
            <CheckCircle2
              className="h-3.5 w-3.5 text-emerald-700"
              aria-hidden="true"
            />
            <span>
              {activeMenuProject.completed
                ? "Reopen Project"
                : "Mark as Completed"}
            </span>
          </button>
          <div className="my-1 border-t border-[#DCE3EC]" />
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              const target = activeMenuProject;
              setOpenMenu(null);
              onDeleteProject(target);
            }}
            className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-semibold text-red-700 hover:bg-red-50"
          >
            <Trash2 className="h-3.5 w-3.5 text-red-700" aria-hidden="true" />
            <span>Delete Project</span>
          </button>
        </div>
      )}
    </div>
  );
}
