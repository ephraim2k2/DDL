"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ChangeEvent, type FormEvent } from "react";
import gsap from "gsap";
import Image from "next/image";
import Link from "next/link";
import { PROJECT_CATEGORIES, type ProjectCategory } from "@/data/ddlData";
import {
  INITIAL_ADMIN_FAQS,
  INITIAL_ADMIN_PROJECTS,
  INITIAL_NEWS_ITEMS,
  type AdminDonation,
  type AdminFaq,
  type AdminProject,
  type AdminViewId,
  type NewsItem,
  type PayoutAccount,
} from "@/components/admin/adminMockData";
import { OverviewView } from "@/components/admin/OverviewView";
import { ProjectsManagerView } from "@/components/admin/ProjectsManagerView";
import { DonationsLedgerView } from "@/components/admin/DonationsLedgerView";
import {
  ContentManagerView,
  type ContactInquiryItem,
} from "@/components/admin/ContentManagerView";
import { SettingsView } from "@/components/admin/SettingsView";
import {
  AlertCircle,
  ArrowRight,
  Bell,
  BookOpen,
  Check,
  ExternalLink,
  Eye,
  EyeOff,
  FolderKanban,
  Landmark,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  Menu,
  Moon,
  Settings,
  ShieldCheck,
  Sun,
  Trash2,
  Upload,
  X,
} from "lucide-react";

const NAV_ITEMS: { id: AdminViewId; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "projects", label: "Projects", icon: FolderKanban },
  { id: "donations", label: "Donations", icon: Landmark },
  { id: "content", label: "Content", icon: BookOpen },
  { id: "settings", label: "Settings", icon: Settings },
];

export default function AdminPortalPage() {
  const [authChecking, setAuthChecking] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [activeView, setActiveView] = useState<AdminViewId>("overview");
  const darkMode = useSyncExternalStore(
    (callback) => {
      window.addEventListener("storage", callback);
      window.addEventListener("ddl-admin-theme-change", callback);
      return () => {
        window.removeEventListener("storage", callback);
        window.removeEventListener("ddl-admin-theme-change", callback);
      };
    },
    () => {
      try {
        return localStorage.getItem("ddl-admin-theme") === "dark";
      } catch {
        return false;
      }
    },
    () => false
  );
  const [viewTransitioning, setViewTransitioning] = useState(false);

  const toggleDarkMode = () => {
    const next = !darkMode;
    try {
      localStorage.setItem("ddl-admin-theme", next ? "dark" : "light");
    } catch {
      // Ignore storage access errors
    }
    window.dispatchEvent(new Event("ddl-admin-theme-change"));
  };
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const loginRootRef = useRef<HTMLDivElement>(null);
  const adminMainRef = useRef<HTMLElement>(null);
  const lastInquiryMutationRef = useRef(0);
  const viewTransitionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );

  const navigateView = (nextView: AdminViewId) => {
    setMobileSidebarOpen(false);
    if (nextView === activeView) return;
    if (viewTransitionTimerRef.current) {
      clearTimeout(viewTransitionTimerRef.current);
    }
    setViewTransitioning(true);
    setActiveView(nextView);
    viewTransitionTimerRef.current = setTimeout(() => {
      setViewTransitioning(false);
      viewTransitionTimerRef.current = null;
    }, 240);
  };

  useEffect(() => {
    if (!notifOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setNotifOpen(false);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [notifOpen]);

  useEffect(() => {
    return () => {
      if (viewTransitionTimerRef.current) {
        clearTimeout(viewTransitionTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (authChecking || authenticated) return;
    const root = loginRootRef.current;
    if (!root) return;

    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const ctx = gsap.context(() => {
        gsap.from("[data-login-animate]", {
          y: 10,
          opacity: 0,
          duration: 0.34,
          stagger: 0.05,
          ease: "power2.out",
          clearProps: "transform,opacity",
        });
      }, root);
      return () => ctx.revert();
    });
    return () => mm.revert();
  }, [authChecking, authenticated]);

  useEffect(() => {
    if (!authenticated) return;
    const main = adminMainRef.current;
    if (!main) return;

    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const ctx = gsap.context(() => {
        gsap.from(main, {
          y: 6,
          opacity: 0,
          duration: 0.25,
          ease: "power2.out",
          clearProps: "transform,opacity",
        });
      }, main);
      return () => ctx.revert();
    });
    return () => mm.revert();
  }, [authenticated, activeView]);

  // Core Admin State (backed by Next.js /api/* routes)
  const [projects, setProjects] = useState<AdminProject[]>(INITIAL_ADMIN_PROJECTS);
  const [categories, setCategories] = useState<string[]>(() =>
    PROJECT_CATEGORIES.filter((c) => c !== "All")
  );
  const [donations, setDonations] = useState<AdminDonation[]>([]);
  const [payoutAccounts, setPayoutAccounts] = useState<PayoutAccount[]>([]);
  const [news, setNews] = useState<NewsItem[]>(INITIAL_NEWS_ITEMS);
  const [faqs, setFaqs] = useState<AdminFaq[]>(INITIAL_ADMIN_FAQS);
  const [inquiries, setInquiries] = useState<ContactInquiryItem[]>([]);
  const [prayerText, setPrayerText] = useState(
    "Lord Jesus Christ, Divine Love Incarnate, bless the Daughters of Divine Love and all who generously partner in our mission of compassion, healing, and liberation."
  );

  // Urgent Appeal Quick-Manager State
  const [appealTarget, setAppealTarget] = useState(45000000);
  const [appealRaised, setAppealRaised] = useState(28800000);
  const [appealPinned, setAppealPinned] = useState(true);

  useEffect(() => {
    let active = true;
    async function checkSession() {
      try {
        const res = await fetch("/api/admin/auth");
        if (active && res.ok) {
          const data = (await res.json()) as { authenticated?: boolean };
          setAuthenticated(Boolean(data.authenticated));
        }
      } catch {
        // Stay unauthenticated on error
      } finally {
        if (active) setAuthChecking(false);
      }
    }
    checkSession();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!authenticated) return;
    let active = true;
    async function loadFromBackend() {
      const fetchStartedAt = Date.now();
      try {
        const [projRes, donRes, portalRes, appealRes, contactRes, payoutRes] =
          await Promise.all([
            fetch("/api/projects", { cache: "no-store" }),
            fetch("/api/donations", { cache: "no-store" }),
            fetch("/api/portal", { cache: "no-store" }),
            fetch("/api/appeals", { cache: "no-store" }),
            fetch("/api/contact", { cache: "no-store" }),
            fetch("/api/admin/payout-accounts", { cache: "no-store" }),
          ]);
        if (!active) return;
        if (payoutRes.ok) {
          const data = (await payoutRes.json()) as {
            payoutAccounts?: PayoutAccount[];
          };
          if (data.payoutAccounts) setPayoutAccounts(data.payoutAccounts);
        }
        if (projRes.ok) {
          const data = (await projRes.json()) as { projects?: AdminProject[] };
          if (data.projects) setProjects(data.projects);
        }
        if (donRes.ok) {
          const data = (await donRes.json()) as { donations?: AdminDonation[] };
          if (data.donations) setDonations(data.donations);
        }
        if (portalRes.ok) {
          const data = (await portalRes.json()) as {
            news?: NewsItem[];
            faqs?: AdminFaq[];
            prayerText?: string;
            categories?: string[];
            appeal?: { targetNgn?: number; raisedNgn?: number; pinned?: boolean };
          };
          if (data.news) setNews(data.news);
          if (data.faqs) setFaqs(data.faqs);
          if (data.prayerText) setPrayerText(data.prayerText);
          if (Array.isArray(data.categories) && data.categories.length > 0) {
            setCategories(data.categories);
          }
          if (data.appeal) {
            if (typeof data.appeal.targetNgn === "number")
              setAppealTarget(data.appeal.targetNgn);
            if (typeof data.appeal.raisedNgn === "number")
              setAppealRaised(data.appeal.raisedNgn);
            if (typeof data.appeal.pinned === "boolean")
              setAppealPinned(data.appeal.pinned);
          }
        }
        if (appealRes.ok) {
          const data = (await appealRes.json()) as {
            appeal?: { targetNgn?: number; raisedNgn?: number; pinned?: boolean };
          };
          if (data.appeal) {
            if (typeof data.appeal.targetNgn === "number")
              setAppealTarget(data.appeal.targetNgn);
            if (typeof data.appeal.raisedNgn === "number")
              setAppealRaised(data.appeal.raisedNgn);
            if (typeof data.appeal.pinned === "boolean")
              setAppealPinned(data.appeal.pinned);
          }
        }
        if (contactRes.ok && fetchStartedAt >= lastInquiryMutationRef.current) {
          const data = (await contactRes.json()) as {
            inquiries?: ContactInquiryItem[];
          };
          if (data.inquiries) setInquiries(data.inquiries);
        }
      } catch {
        // Keep initial state on network error
      }
    }
    loadFromBackend();

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        loadFromBackend();
      }
    }, 5000);

    const handleFocusOrVisibility = () => {
      if (document.visibilityState === "visible") {
        loadFromBackend();
      }
    };

    window.addEventListener("focus", handleFocusOrVisibility);
    document.addEventListener("visibilitychange", handleFocusOrVisibility);

    return () => {
      active = false;
      window.clearInterval(intervalId);
      window.removeEventListener("focus", handleFocusOrVisibility);
      document.removeEventListener("visibilitychange", handleFocusOrVisibility);
    };
  }, [authenticated]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSubmitting(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      if (res.ok) {
        setAuthenticated(true);
        setLoginPassword("");
        setShowPassword(false);
        notify("Welcome back! Signed in successfully.");
      } else {
        setAuthError("Invalid email or password. Please try again.");
      }
    } catch {
      setAuthError("Unable to reach authentication service.");
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogout = async () => {
    setSignOutModalOpen(false);
    try {
      await fetch("/api/admin/auth", { method: "DELETE" });
    } catch {
      // Ignore network errors on logout
    }
    setAuthenticated(false);
    setLoginPassword("");
    setShowPassword(false);
  };

  // Toast Feedback
  const [toast, setToast] = useState<string | null>(null);
  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((c) => (c === msg ? null : c)), 2800);
  };

  // Slide-Over Project Drawer State
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<AdminProject | null>(null);
  const [projTitle, setProjTitle] = useState("");
  const [projCategory, setProjCategory] =
    useState<Exclude<ProjectCategory, "All">>("Education & Formation");
  const [projSummary, setProjSummary] = useState("");
  const [projDescription, setProjDescription] = useState("");
  const [projTarget, setProjTarget] = useState("15000000");
  const [projRaised, setProjRaised] = useState("0");
  const [projFeatured, setProjFeatured] = useState(false);
  const [projCompleted, setProjCompleted] = useState(false);
  const [projThumbnail, setProjThumbnail] = useState("");
  const [projPayoutAccountId, setProjPayoutAccountId] = useState("");
  const [creatingInlineCat, setCreatingInlineCat] = useState(false);
  const [inlineCatInput, setInlineCatInput] = useState("");
  const [projUploading, setProjUploading] = useState(false);
  const [projUploadError, setProjUploadError] = useState<string | null>(null);

  // Delete Project Confirmation Modal State
  const [projectToDelete, setProjectToDelete] = useState<AdminProject | null>(
    null
  );
  const [deletingProject, setDeletingProject] = useState(false);

  const [signOutModalOpen, setSignOutModalOpen] = useState(false);

  const openNewProjectDrawer = () => {
    setEditingProject(null);
    setProjTitle("");
    setProjCategory("Education & Formation");
    setProjSummary("");
    setProjDescription("");
    setProjTarget("15000000");
    setProjRaised("0");
    setProjFeatured(false);
    setProjCompleted(false);
    setProjThumbnail("");
    setProjPayoutAccountId("");
    setProjUploadError(null);
    setDrawerOpen(true);
  };

  const openEditProjectDrawer = (p: AdminProject) => {
    setEditingProject(p);
    setProjTitle(p.title);
    setProjCategory(p.category);
    setProjSummary(p.summary);
    setProjDescription(p.description);
    setProjTarget(String(p.targetNgn));
    setProjRaised(String(p.raisedNgn));
    setProjFeatured(p.featured);
    setProjCompleted(Boolean(p.completed));
    setProjThumbnail(p.thumbnail || "");
    setProjPayoutAccountId(p.payoutAccountId || "");
    setProjUploadError(null);
    setDrawerOpen(true);
  };

  const handleProjectImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProjUploadError(null);
    setProjUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setProjUploadError(data.error ?? "Failed to upload picture.");
        return;
      }
      setProjThumbnail(data.url);
      notify("Project picture uploaded.");
    } catch {
      setProjUploadError("Network error while uploading picture.");
    } finally {
      setProjUploading(false);
      e.target.value = "";
    }
  };

  const handleConfirmDeleteProject = async () => {
    if (!projectToDelete) return;
    setDeletingProject(true);
    const target = projectToDelete;
    try {
      const res = await fetch(
        `/api/projects?id=${encodeURIComponent(target.id)}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        setProjects((prev) => prev.filter((p) => p.id !== target.id));
        notify(`Deleted project “${target.title}”.`);
      } else {
        notify("Could not delete project.");
      }
    } catch {
      notify("Network error while deleting project.");
    } finally {
      setDeletingProject(false);
      setProjectToDelete(null);
    }
  };

  const handleAddCategory = async (rawName: string) => {
    const trimmed = rawName.trim().slice(0, 80);
    if (!trimmed || trimmed.toLowerCase() === "all") return;
    if (categories.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
      notify(`Category “${trimmed}” already exists.`);
      return;
    }
    const next = [...categories, trimmed];
    setCategories(next);
    try {
      await fetch("/api/portal", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categories: next }),
      });
      notify(`Created category “${trimmed}”.`);
    } catch {
      notify("Unable to save new category.");
    }
  };

  const handleDeleteCategory = async (name: string) => {
    if (categories.length <= 1) {
      notify("At least one category must remain.");
      return;
    }
    const next = categories.filter((c) => c !== name);
    const fallbackCategory = next[0] || "General";
    setCategories(next);

    const affected = projects.filter((p) => p.category === name);
    if (affected.length > 0) {
      setProjects((prev) =>
        prev.map((p) =>
          p.category === name ? { ...p, category: fallbackCategory } : p
        )
      );
    }

    try {
      await Promise.all([
        fetch("/api/portal", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ categories: next }),
        }),
        ...affected.map((p) =>
          fetch("/api/projects", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: p.id, category: fallbackCategory }),
          })
        ),
      ]);
      notify(`Deleted category “${name}”.`);
    } catch {
      notify("Unable to delete category.");
    }
  };

  const handleSaveProject = async (e: FormEvent) => {
    e.preventDefault();
    if (!projTitle.trim()) return;

    const targetNum = Number(projTarget) || 0;
    const raisedNum = Number(projRaised) || 0;

    if (editingProject) {
      const updatedFields = {
        id: editingProject.id,
        title: projTitle.trim(),
        category: projCategory,
        summary: projSummary.trim(),
        description: projDescription.trim(),
        targetNgn: targetNum,
        raisedNgn: raisedNum,
        featured: projFeatured,
        completed: projCompleted,
        thumbnail: projThumbnail,
        payoutAccountId: projPayoutAccountId || "",
      };
      setProjects((prev) =>
        prev.map((p) =>
          p.id === editingProject.id
            ? {
                ...p,
                ...updatedFields,
                payoutAccountId: projPayoutAccountId || undefined,
              }
            : p
        )
      );
      await fetch("/api/projects", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedFields),
      });
      notify(`Updated “${projTitle.trim()}”.`);
    } else {
      const payload = {
        title: projTitle.trim(),
        category: projCategory,
        summary: projSummary.trim() || "New apostolic ministry project.",
        description: projDescription.trim() || projSummary.trim(),
        targetNgn: targetNum,
        raisedNgn: raisedNum,
        status: "Published" as const,
        featured: projFeatured,
        completed: projCompleted,
        thumbnail: projThumbnail,
        payoutAccountId: projPayoutAccountId || undefined,
      };
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = (await res.json()) as { project: AdminProject };
        setProjects((prev) => [data.project, ...prev]);
        notify(`Created project “${data.project.title}”.`);
      }
    }
    setDrawerOpen(false);
  };

  const handleVerifyStoredDonation = async (refOrId: string) => {
    setDonations((prev) =>
      prev.map((d) => (d.id === refOrId ? { ...d, status: "Verified" } : d))
    );
    await fetch("/api/donations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: refOrId, status: "Verified" }),
    });
    notify(`Verified transaction ${refOrId}.`);
  };

  const handleSendStoredReceipt = async (refOrId: string) => {
    setDonations((prev) =>
      prev.map((d) => (d.id === refOrId ? { ...d, receiptSent: true } : d))
    );
    await fetch("/api/donations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: refOrId, receiptSent: true }),
    });
    notify(`Official receipt emailed for ${refOrId}.`);
  };

  const currentNav = NAV_ITEMS.find((n) => n.id === activeView) ?? NAV_ITEMS[0];

  if (authChecking) {
    return (
      <div className="min-h-screen bg-[#FAF8F3] flex items-center justify-center p-6">
        <Image
          src="/images/ddl-logo.png"
          alt="Loading DDL Admin Portal"
          width={96}
          height={68}
          priority
          className="h-16 w-auto object-contain"
        />
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div
        ref={loginRootRef}
        className="min-h-screen w-full bg-[#F7F7F4] grid grid-cols-1 lg:grid-cols-12"
      >
        {/* Left Visual Panel (Obsidian Dark + DDL Blue + Mission Photography) */}
        <div
          data-login-animate
          className="lg:col-span-6 relative overflow-hidden bg-[#111214] p-8 sm:p-12 lg:p-16 text-white flex flex-col justify-between min-h-[300px] lg:min-h-screen"
        >
          <Image
            src="/images/ddl-hero-community.jpg"
            alt="Daughters of Divine Love community outreach"
            fill
            priority
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-cover object-center opacity-55"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111214]/95 via-[#111214]/55 to-[#2DB5E8]/70"
          />

          {/* Brand Header */}
          <div className="relative z-10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Image
                src="/images/ddl-logo.png"
                alt="DDL Crest"
                width={60}
                height={44}
                className="h-12 w-auto object-contain"
              />
              <span className="rounded-full border border-white/20 bg-[#111214]/60 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-white backdrop-blur-xs">
                Donation Portal
              </span>
            </div>
          </div>

          {/* Hero Statement */}
          <div className="relative z-10 my-10 lg:my-auto space-y-4 max-w-md">
            <div className="h-1 w-12 rounded-full bg-[#2DB5E8]" />
            <h1 className="text-3xl sm:text-4xl xl:text-[44px] font-bold tracking-tight leading-[1.1] text-white !font-sans">
              Stewardship &amp; mission,{" "}
              <span className="text-[#2DB5E8]">unified.</span>
            </h1>
            <p className="text-sm leading-relaxed text-white/80">
              Manage apostolic projects, verify donor contributions, and oversee
              development office appeals in one secure workspace.
            </p>
          </div>

          {/* Bottom Mission Pillars */}
          <div className="relative z-10 hidden sm:grid grid-cols-3 gap-4 rounded-2xl border border-white/15 bg-[#111214]/70 p-4 backdrop-blur-md">
            <div>
              <p className="text-sm font-bold text-white">12 Regions</p>
              <p className="text-[11px] text-white/70">Nigeria &amp; Diaspora</p>
            </div>
            <div className="border-l border-white/15 pl-4">
              <p className="text-sm font-bold text-[#2DB5E8]">Live Ledger</p>
              <p className="text-[11px] text-white/70">Verified Donations</p>
            </div>
            <div className="border-l border-white/15 pl-4">
              <p className="text-sm font-bold text-white">Direct Appeals</p>
              <p className="text-[11px] text-white/70">Project Oversight</p>
            </div>
          </div>
        </div>

        {/* Right Sign-In Form Panel */}
        <div
          data-login-animate
          className="lg:col-span-6 p-6 sm:p-10 lg:p-16 flex flex-col justify-between bg-[#F7F7F4] lg:min-h-screen"
        >
          <div className="flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#E5E7EB] bg-white px-3.5 py-1.5 text-[11px] font-semibold text-[#111214]">
              <span className="h-2 w-2 rounded-full bg-[#2DB5E8]" />
              Admin Workspace
            </span>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#111214] hover:border-[#2DB5E8] hover:text-[#2DB5E8] transition-colors"
            >
              <span>Back to website</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="my-auto py-8 w-full max-w-[440px] mx-auto">
            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-8 sm:p-10 space-y-6">
              <div className="space-y-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#2DB5E8] text-white">
                  <ShieldCheck className="h-6 w-6" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#2DB5E8]">
                    Welcome Back
                  </p>
                  <h2 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[#111214] !font-sans">
                    Sign in to Admin Portal
                  </h2>
                  <p className="mt-1 text-xs sm:text-sm text-[#525866]">
                    Enter your Development Office credentials to continue.
                  </p>
                </div>
              </div>

              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label
                    htmlFor="admin-email"
                    className="block text-xs font-semibold text-[#111214] mb-1.5"
                  >
                    Email address
                  </label>
                  <div className="relative">
                    <Mail
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B]"
                      aria-hidden="true"
                    />
                    <input
                      id="admin-email"
                      name="email"
                      type="email"
                      required
                      autoComplete="username"
                      enterKeyHint="next"
                      autoCorrect="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      aria-invalid={Boolean(authError)}
                      aria-describedby={authError ? "admin-auth-error" : undefined}
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full min-h-[48px] rounded-xl border border-[#E5E7EB] bg-[#F7F7F4] pl-10 pr-3.5 py-2.5 text-base sm:text-sm text-[#111214] placeholder:text-[#94A3B8] transition-colors focus:border-[#2DB5E8] focus:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DB5E8]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="admin-password"
                    className="block text-xs font-semibold text-[#111214] mb-1.5"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Lock
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B]"
                      aria-hidden="true"
                    />
                    <input
                      id="admin-password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      required
                      autoComplete="current-password"
                      enterKeyHint="done"
                      aria-invalid={Boolean(authError)}
                      aria-describedby={authError ? "admin-auth-error" : undefined}
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full min-h-[48px] rounded-xl border border-[#E5E7EB] bg-[#F7F7F4] pl-10 pr-12 py-2.5 text-base sm:text-sm text-[#111214] placeholder:text-[#94A3B8] transition-colors focus:border-[#2DB5E8] focus:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DB5E8]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-pressed={showPassword}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-2 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-lg text-[#525866] hover:bg-white hover:text-[#111214] focus-visible:outline-2 focus-visible:outline-[#2DB5E8]"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                {authError && (
                  <div
                    id="admin-auth-error"
                    role="alert"
                    aria-live="polite"
                    className="flex items-center gap-2 rounded-xl border border-[#F5C6BA] bg-[#FFF5F2] px-3.5 py-2.5 text-xs font-medium text-[#B43C1D]"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{authError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="mt-2 inline-flex w-full min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#2DB5E8] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1B9ED0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DB5E8] disabled:opacity-60"
                >
                  <span>{authSubmitting ? "Signing in..." : "Sign In"}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </form>
            </div>
          </div>

          <p className="text-center text-[11px] text-[#64748B]">
            Protected by encrypted HTTP-only session authentication · DDL Development Office
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      data-admin-root=""
      data-admin-dark={darkMode ? "true" : "false"}
      className="min-h-screen bg-[#F4F7FA] text-[#0F172A] flex flex-col transition-colors"
    >
      {/* Top Navigation Pill Bar (Reference Design System with Marian Blue Palette) */}
      <header className="sticky top-0 z-30 bg-[#FFFFFF] border-b border-[#DCE3EC]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Brand */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden rounded-full border border-[#DCE3EC] bg-[#FFFFFF] p-2 text-[#0F172A]"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
            <Image
              src="/images/ddl-logo.png"
              alt="DDL Logo"
              width={114}
              height={36}
              className="h-8 w-auto shrink-0 object-contain"
            />
          </div>

          {/* Center Pill Navigation (Desktop) */}
          <nav
            aria-label="Admin Navigation"
            className="hidden lg:flex items-center gap-1 rounded-full border border-[#DCE3EC] bg-[#FAF8F3] p-1"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateView(item.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-[#2DB5E8] text-white"
                      : "text-[#475569] hover:text-[#0F172A]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Utility Pills */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleDarkMode}
              aria-label={
                darkMode ? "Switch to light mode" : "Switch to dark mode"
              }
              title={darkMode ? "Light mode" : "Dark mode"}
              className="rounded-full border border-[#DCE3EC] bg-[#FFFFFF] p-2 text-[#0F172A] hover:border-[#2DB5E8]"
            >
              {darkMode ? (
                <Sun className="h-4 w-4 text-[#2DB5E8]" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <div ref={notifRef} className="relative">
              {(() => {
                const pendingDonations = donations.filter(
                  (d) => d.status === "Pending Verification"
                );
                const unreadInquiries = inquiries.filter(
                  (i) => i.status === "Unread"
                );
                const pendingReceipts = donations.filter(
                  (d) => d.status === "Verified" && !d.receiptSent
                );
                const recentVerified = donations
                  .filter((d) => d.status === "Verified")
                  .slice(0, 3);
                const actionCount =
                  pendingDonations.length + unreadInquiries.length;

                return (
                  <>
                    <button
                      type="button"
                      onClick={() => setNotifOpen((prev) => !prev)}
                      aria-expanded={notifOpen}
                      aria-haspopup="true"
                      aria-label={`Notifications (${actionCount} pending)`}
                      className="relative rounded-full border border-[#DCE3EC] bg-[#FFFFFF] p-2 text-[#0F172A] hover:border-[#2DB5E8]"
                    >
                      <Bell className="h-4 w-4" aria-hidden="true" />
                      {actionCount > 0 && (
                        <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#2DB5E8] px-1 text-[10px] font-bold text-white tabular-nums">
                          {actionCount > 9 ? "9+" : actionCount}
                        </span>
                      )}
                    </button>

                    {notifOpen && (
                      <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl border border-[#DCE3EC] bg-[#FFFFFF] z-50 overflow-hidden">
                        <div className="flex items-center justify-between border-b border-[#DCE3EC] px-4 py-3">
                          <span className="text-xs font-semibold uppercase tracking-wider text-[#0F172A]">
                            Notifications
                          </span>
                          <span className="rounded-full bg-[#F4F7FA] px-2.5 py-0.5 text-[11px] font-semibold text-[#2DB5E8] tabular-nums">
                            {actionCount} pending
                          </span>
                        </div>

                        <div className="max-h-80 overflow-y-auto divide-y divide-[#DCE3EC]">
                          {pendingDonations.map((d) => (
                            <button
                              key={d.id}
                              type="button"
                              onClick={() => {
                                setNotifOpen(false);
                                navigateView("donations");
                              }}
                              className="flex w-full items-start justify-between gap-3 px-4 py-3 text-left hover:bg-[#FAF8F3] transition-colors"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-[#0F172A] truncate">
                                  Pending donation · {d.donorName}
                                </p>
                                <p className="text-[11px] text-[#475569] truncate">
                                  {d.currency === "NGN" ? "₦" : "$"}
                                  {d.amount.toLocaleString()} · {d.projectTitle}
                                </p>
                              </div>
                              <span className="shrink-0 text-[11px] font-semibold text-amber-700">
                                Verify →
                              </span>
                            </button>
                          ))}

                          {unreadInquiries.map((inq) => (
                            <button
                              key={inq.id}
                              type="button"
                              onClick={() => {
                                setNotifOpen(false);
                                navigateView("content");
                              }}
                              className="flex w-full items-start justify-between gap-3 px-4 py-3 text-left hover:bg-[#FAF8F3] transition-colors"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-[#0F172A] truncate">
                                  Unread message · {inq.name}
                                </p>
                                <p className="text-[11px] text-[#475569] truncate">
                                  {inq.topic}
                                </p>
                              </div>
                              <span className="shrink-0 text-[11px] font-semibold text-[#2DB5E8]">
                                Read →
                              </span>
                            </button>
                          ))}

                          {pendingReceipts.length > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setNotifOpen(false);
                                navigateView("donations");
                              }}
                              className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-[#FAF8F3] transition-colors"
                            >
                              <p className="text-xs font-medium text-[#0F172A]">
                                {pendingReceipts.length} verified{" "}
                                {pendingReceipts.length === 1
                                  ? "donation awaits"
                                  : "donations await"}{" "}
                                a receipt
                              </p>
                              <span className="shrink-0 text-[11px] font-semibold text-[#2DB5E8]">
                                Send →
                              </span>
                            </button>
                          )}

                          {recentVerified.map((d) => (
                            <button
                              key={`recent-${d.id}`}
                              type="button"
                              onClick={() => {
                                setNotifOpen(false);
                                navigateView("donations");
                              }}
                              className="flex w-full items-start justify-between gap-3 px-4 py-3 text-left hover:bg-[#FAF8F3] transition-colors"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-medium text-[#0F172A] truncate">
                                  Payment verified · {d.donorName}
                                </p>
                                <p className="text-[11px] text-[#475569] truncate">
                                  {d.currency === "NGN" ? "₦" : "$"}
                                  {d.amount.toLocaleString()} · {d.date}
                                </p>
                              </div>
                              <span className="shrink-0 text-[11px] font-semibold text-emerald-700">
                                Verified
                              </span>
                            </button>
                          ))}

                          {actionCount === 0 &&
                            pendingReceipts.length === 0 &&
                            recentVerified.length === 0 && (
                              <p className="px-4 py-6 text-center text-xs text-[#475569]">
                                All caught up — no notifications yet.
                              </p>
                            )}
                        </div>
                      </div>
                    )}
                  </>
                );
              })()}
            </div>

            <Link
              href="/"
              className="hidden xl:inline-flex items-center gap-1.5 rounded-full border border-[#DCE3EC] bg-[#FFFFFF] px-3.5 py-1.5 text-xs font-semibold text-[#0F172A] hover:border-[#2DB5E8]"
            >
              <span>Website</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>

            <button
              type="button"
              onClick={() => setSignOutModalOpen(true)}
              title="Sr. Mary Diana Eneduanya — Sign Out"
              aria-label="Sign out of Admin Portal"
              className="inline-flex items-center gap-2 rounded-full border border-[#DCE3EC] bg-[#FAF8F3] pl-1.5 pr-3 py-1 text-xs font-semibold text-[#0F172A] hover:border-[#2DB5E8]"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#1B9ED0] text-[10px] font-bold text-[#E6C667]">
                SD
              </span>
              <span className="hidden md:inline">Sign Out</span>
              <LogOut className="h-3.5 w-3.5 text-[#475569]" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#0F172A]/30"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <aside className="relative z-50 flex w-72 flex-col justify-between bg-[#FFFFFF] border-r border-[#DCE3EC]">
            <div>
              <div className="h-16 px-4 border-b border-[#DCE3EC] flex items-center justify-between">
                <span className="font-serif text-sm font-semibold text-[#0F172A]">
                  DDL Admin Portal
                </span>
                <button
                  type="button"
                  onClick={() => setMobileSidebarOpen(false)}
                  aria-label="Close navigation"
                  className="rounded-full border border-[#DCE3EC] p-1.5"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <nav className="py-4 px-3 space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activeView === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        navigateView(item.id);
                        setMobileSidebarOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-left text-sm font-medium rounded-full ${
                        active
                          ? "bg-[#1B9ED0] text-white font-semibold"
                          : "text-[#475569] hover:bg-[#F4F7FA]"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
            <div className="border-t border-[#DCE3EC] p-4 space-y-3">
              <div className="rounded-xl border border-[#DCE3EC] bg-[#FAF8F3] p-3">
                <p className="text-xs font-semibold text-[#0F172A]">
                  Sr. Mary Diana Eneduanya
                </p>
                <p className="text-[11px] text-[#475569]">
                  Development Office Admin
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMobileSidebarOpen(false);
                  setSignOutModalOpen(true);
                }}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#DCE3EC] bg-[#FFFFFF] px-3.5 py-2 text-xs font-semibold text-[#0F172A]"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Active View Content */}
        <main
          ref={adminMainRef}
          className="relative flex-1 px-4 sm:px-6 lg:px-8 py-6 sm:py-8 max-w-7xl w-full mx-auto space-y-6"
        >
          {viewTransitioning && (
            <div
              role="status"
              aria-live="polite"
              aria-label="Loading section"
              className="fixed inset-x-0 top-0 z-40 pointer-events-none"
            >
              <div className="h-0.5 w-full bg-[#DCE3EC] overflow-hidden">
                <div className="h-full w-1/2 animate-pulse bg-[#1B9ED0]" />
              </div>
              <div className="flex justify-center pt-20">
                <Image
                  src="/images/ddl-logo.png"
                  alt="Daughters of Divine Love"
                  width={132}
                  height={42}
                  className="h-12 w-auto object-contain animate-pulse"
                />
              </div>
            </div>
          )}
          {activeView !== "overview" && (
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#0F172A]">
                  {currentNav.label}
                </h1>
                <p className="text-xs sm:text-sm text-[#475569] mt-0.5">
                  DDL Development Office &bull; {currentNav.label} Management
                </p>
              </div>
            </div>
          )}
          {activeView === "overview" && (
            <OverviewView
              appealTarget={appealTarget}
              appealRaised={appealRaised}
              appealPinned={appealPinned}
              onUpdateAppeal={async (t, r, p) => {
                setAppealTarget(t);
                setAppealRaised(r);
                setAppealPinned(p);
                try {
                  await fetch("/api/appeals", {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      targetNgn: t,
                      raisedNgn: r,
                      pinned: p,
                    }),
                  });
                } catch {
                  // Ignore network error
                }
              }}
              donations={donations}
              projects={projects}
              inquiries={inquiries}
              onNavigateView={(view) => navigateView(view)}
              onOpenNewProject={openNewProjectDrawer}
              onVerifyDonation={handleVerifyStoredDonation}
              onSendReceipt={handleSendStoredReceipt}
            />
          )}

          {activeView === "projects" && (
            <ProjectsManagerView
              projects={projects}
              categories={categories}
              onAddCategory={handleAddCategory}
              onDeleteCategory={handleDeleteCategory}
              onOpenNewDrawer={openNewProjectDrawer}
              onEditProject={openEditProjectDrawer}
              onDeleteProject={(project) => setProjectToDelete(project)}
              onToggleStatus={async (id) => {
                const target = projects.find((p) => p.id === id);
                if (!target) return;
                const nextStatus =
                  target.status === "Published" ? "Draft" : "Published";
                setProjects((prev) =>
                  prev.map((p) =>
                    p.id === id ? { ...p, status: nextStatus } : p
                  )
                );
                try {
                  await fetch("/api/projects", {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ id, status: nextStatus }),
                  });
                } catch {
                  // Ignore network error
                }
                notify("Project visibility updated.");
              }}
              onToggleCompleted={async (id) => {
                const target = projects.find((p) => p.id === id);
                if (!target) return;
                const nextCompleted = !target.completed;
                setProjects((prev) =>
                  prev.map((p) =>
                    p.id === id ? { ...p, completed: nextCompleted } : p
                  )
                );
                try {
                  await fetch("/api/projects", {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ id, completed: nextCompleted }),
                  });
                } catch {
                  // Ignore network error
                }
                notify(
                  nextCompleted
                    ? `Marked “${target.title}” as completed.`
                    : `Reopened “${target.title}”.`
                );
              }}
            />
          )}

          {activeView === "donations" && (
            <DonationsLedgerView
              donations={donations}
              onVerifyDonation={handleVerifyStoredDonation}
              onSendReceipt={handleSendStoredReceipt}
            />
          )}

          {activeView === "content" && (
            <ContentManagerView
              news={news}
              onAddNews={async (item) => {
                const updated = [item, ...news];
                setNews(updated);
                await fetch("/api/portal", {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ news: updated }),
                });
                notify("Project news update published.");
              }}
              prayerText={prayerText}
              onSavePrayer={async (text) => {
                setPrayerText(text);
                await fetch("/api/portal", {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ prayerText: text }),
                });
                notify("Congregational prayer updated.");
              }}
              faqs={faqs}
              onSaveFaqs={async (updated) => {
                setFaqs(updated);
                await fetch("/api/portal", {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ faqs: updated }),
                });
                notify("Donor FAQs updated.");
              }}
              inquiries={inquiries}
              onToggleInquiryStatus={async (id, nextStatus) => {
                lastInquiryMutationRef.current = Date.now();
                setInquiries((prev) =>
                  prev.map((inq) =>
                    inq.id === id ? { ...inq, status: nextStatus } : inq
                  )
                );
                try {
                  const res = await fetch("/api/contact", {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ id, status: nextStatus }),
                  });
                  if (res.ok) {
                    const data = (await res.json()) as {
                      inquiry?: ContactInquiryItem;
                    };
                    if (data.inquiry) {
                      setInquiries((prev) =>
                        prev.map((inq) =>
                          inq.id === id ? data.inquiry! : inq
                        )
                      );
                    }
                  }
                } catch {
                  // Ignore network error
                }
                notify(`Inquiry marked as ${nextStatus}.`);
              }}
            />
          )}

          {activeView === "settings" && (
            <SettingsView
              onNotify={notify}
              payoutAccounts={payoutAccounts}
              onPayoutAccountsChange={setPayoutAccounts}
            />
          )}
        </main>
      </div>

      {/* Slide-Over Project Drawer (Flat 1px border, NO shadow) */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-[#0F172A]/30"
            onClick={() => setDrawerOpen(false)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="drawer-title"
            className="relative z-50 w-full max-w-lg bg-[#FFFFFF] border-l border-[#DCE3EC] h-full overflow-y-auto p-6 sm:p-8 flex flex-col justify-between"
          >
            <form onSubmit={handleSaveProject} className="space-y-5">
              <div className="flex items-center justify-between border-b border-[#DCE3EC] pb-4">
                <h2
                  id="drawer-title"
                  className="font-serif text-xl font-semibold text-[#0F172A]"
                >
                  {editingProject ? "Edit Project" : "New Project"}
                </h2>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close drawer"
                  className="rounded-md border border-[#DCE3EC] p-1.5 text-[#475569] hover:text-[#0F172A]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="d-title"
                  className="block text-xs font-semibold text-[#475569]"
                >
                  Project Title
                </label>
                <input
                  id="d-title"
                  type="text"
                  required
                  value={projTitle}
                  onChange={(e) => setProjTitle(e.target.value)}
                  className="w-full rounded-md border border-[#DCE3EC] bg-[#FFFFFF] px-3 py-2 text-sm text-[#0F172A]"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="d-cat"
                    className="block text-xs font-semibold text-[#475569]"
                  >
                    Category
                  </label>
                  <button
                    type="button"
                    onClick={() => setCreatingInlineCat((prev) => !prev)}
                    className="text-[11px] font-semibold text-[#2DB5E8] hover:underline"
                  >
                    {creatingInlineCat ? "Cancel" : "+ New Category"}
                  </button>
                </div>
                {creatingInlineCat ? (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Enter new category name"
                      value={inlineCatInput}
                      onChange={(e) => setInlineCatInput(e.target.value)}
                      className="flex-1 rounded-md border border-[#2DB5E8] bg-[#FFFFFF] px-3 py-2 text-sm text-[#0F172A] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        const trimmed = inlineCatInput.trim().slice(0, 80);
                        if (!trimmed) return;
                        await handleAddCategory(trimmed);
                        setProjCategory(trimmed);
                        setInlineCatInput("");
                        setCreatingInlineCat(false);
                      }}
                      className="rounded-md bg-[#2DB5E8] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1B9ED0]"
                    >
                      Save
                    </button>
                  </div>
                ) : (
                  <select
                    id="d-cat"
                    value={projCategory}
                    onChange={(e) =>
                      setProjCategory(
                        e.target.value as Exclude<ProjectCategory, "All">
                      )
                    }
                    className="w-full rounded-md border border-[#DCE3EC] bg-[#FFFFFF] px-3 py-2 text-sm text-[#0F172A]"
                  >
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="d-summary"
                  className="block text-xs font-semibold text-[#475569]"
                >
                  Short Summary
                </label>
                <input
                  id="d-summary"
                  type="text"
                  value={projSummary}
                  onChange={(e) => setProjSummary(e.target.value)}
                  className="w-full rounded-md border border-[#DCE3EC] bg-[#FFFFFF] px-3 py-2 text-sm text-[#0F172A]"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="d-desc"
                  className="block text-xs font-semibold text-[#475569]"
                >
                  Full Story / Description
                </label>
                <textarea
                  id="d-desc"
                  rows={3}
                  value={projDescription}
                  onChange={(e) => setProjDescription(e.target.value)}
                  className="w-full rounded-md border border-[#DCE3EC] bg-[#FFFFFF] px-3 py-2 text-sm text-[#0F172A]"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label
                    htmlFor="d-target"
                    className="block text-xs font-semibold text-[#475569]"
                  >
                    Target Budget (NGN)
                  </label>
                  <input
                    id="d-target"
                    type="number"
                    value={projTarget}
                    onChange={(e) => setProjTarget(e.target.value)}
                    className="w-full rounded-md border border-[#DCE3EC] bg-[#FFFFFF] px-3 py-2 text-sm tabular-nums"
                  />
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="d-raised"
                    className="block text-xs font-semibold text-[#475569]"
                  >
                    Offline Funds Raised (NGN)
                  </label>
                  <input
                    id="d-raised"
                    type="number"
                    value={projRaised}
                    onChange={(e) => setProjRaised(e.target.value)}
                    className="w-full rounded-md border border-[#DCE3EC] bg-[#FFFFFF] px-3 py-2 text-sm tabular-nums"
                  />
                </div>
              </div>

              {/* Project Picture Upload & Preview */}
              <div className="space-y-2">
                <span className="block text-xs font-semibold text-[#475569]">
                  Project Picture
                </span>
                <div className="rounded-lg border border-dashed border-[#DCE3EC] bg-[#FFFFFF] p-4 space-y-3">
                  {projThumbnail && (
                    <div className="space-y-2">
                      <div className="aspect-[16/9] w-full overflow-hidden rounded-md border border-[#DCE3EC] bg-[#F4F7FA]">
                        <Image
                          src={projThumbnail}
                          alt={projTitle || "Project preview"}
                          width={640}
                          height={360}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => setProjThumbnail("")}
                        className="text-xs font-medium text-red-700 hover:underline"
                      >
                        Remove picture
                      </button>
                    </div>
                  )}
                  <label className="relative flex cursor-pointer flex-col items-center justify-center gap-1 overflow-hidden rounded-md border border-[#DCE3EC] bg-[#F4F7FA] px-4 py-3 text-center hover:border-[#2DB5E8] transition-colors">
                    <Upload
                      className="h-5 w-5 text-[#2DB5E8]"
                      aria-hidden="true"
                    />
                    <span className="text-xs font-semibold text-[#0F172A]">
                      {projUploading
                        ? "Uploading picture..."
                        : "Choose Picture to Upload"}
                    </span>
                    <span className="text-[11px] text-[#475569]">
                      JPG, PNG, WebP, or GIF (max 4 MB)
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      disabled={projUploading}
                      onChange={handleProjectImageUpload}
                      className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                    />
                  </label>
                  <div className="space-y-1">
                    <label
                      htmlFor="d-thumb-url"
                      className="block text-[11px] font-medium text-[#475569]"
                    >
                      Or paste an image URL
                    </label>
                    <input
                      id="d-thumb-url"
                      type="url"
                      placeholder="https://..."
                      value={projThumbnail}
                      onChange={(e) => setProjThumbnail(e.target.value)}
                      className="w-full rounded-md border border-[#DCE3EC] bg-[#FFFFFF] px-3 py-1.5 text-xs text-[#0F172A]"
                    />
                  </div>
                  {projUploadError && (
                    <p
                      role="alert"
                      className="text-xs font-medium text-red-700"
                    >
                      {projUploadError}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="d-payout"
                  className="block text-xs font-semibold text-[#475569]"
                >
                  Paystack Settlement / Payout Account
                </label>
                <select
                  id="d-payout"
                  value={projPayoutAccountId}
                  onChange={(e) => setProjPayoutAccountId(e.target.value)}
                  className="w-full rounded-md border border-[#DCE3EC] bg-[#FFFFFF] px-3 py-2 text-sm text-[#0F172A]"
                >
                  <option value="">
                    Use Default Payout Account
                    {payoutAccounts.find((a) => a.isDefault)
                      ? ` (${payoutAccounts.find((a) => a.isDefault)!.label})`
                      : " (Main Paystack Balance)"}
                  </option>
                  {payoutAccounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.label} — {acc.bankName} ({acc.accountNumber})
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-[#475569]">
                  Donations for this project will settle into the chosen bank
                  account via Paystack. Manage accounts in Settings → Payout
                  Accounts.
                </p>
              </div>

              <label className="flex items-center gap-2.5 text-sm font-medium text-[#0F172A]">
                <input
                  type="checkbox"
                  checked={projFeatured}
                  onChange={(e) => setProjFeatured(e.target.checked)}
                  className="h-4 w-4 accent-[#2DB5E8]"
                />
                <span>Feature on Homepage</span>
              </label>

              <label className="flex items-center gap-2.5 text-sm font-medium text-[#0F172A]">
                <input
                  type="checkbox"
                  checked={projCompleted}
                  onChange={(e) => setProjCompleted(e.target.checked)}
                  className="h-4 w-4 accent-[#2DB5E8]"
                />
                <span>Mark Project as Completed</span>
              </label>

              <div className="pt-4 border-t border-[#DCE3EC] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="rounded-md border border-[#DCE3EC] bg-[#FFFFFF] px-4 py-2 text-sm font-semibold text-[#0F172A]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-md bg-[#2DB5E8] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1B9ED0]"
                >
                  {editingProject ? "Save Changes" : "Create Project"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Project Confirmation Modal (Flat 1px border, NO shadow) */}
      {projectToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[#0F172A]/35"
            onClick={() => !deletingProject && setProjectToDelete(null)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-project-modal-title"
            className="relative z-50 w-full max-w-sm rounded-lg border border-[#DCE3EC] bg-[#FFFFFF] p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="delete-project-modal-title"
                  className="font-serif text-xl font-semibold text-[#0F172A]"
                >
                  Delete this project?
                </h2>
                <p className="mt-1.5 text-sm text-[#475569]">
                  &ldquo;{projectToDelete.title}&rdquo; will be permanently
                  removed from the portal and database.
                </p>
              </div>
              <button
                type="button"
                disabled={deletingProject}
                onClick={() => setProjectToDelete(null)}
                aria-label="Close delete confirmation modal"
                className="rounded-md border border-[#DCE3EC] p-1.5 text-[#475569] hover:text-[#0F172A]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex justify-end gap-2.5 pt-2 border-t border-[#DCE3EC]">
              <button
                type="button"
                disabled={deletingProject}
                onClick={() => setProjectToDelete(null)}
                className="rounded-md border border-[#DCE3EC] bg-[#FFFFFF] px-4 py-2 text-sm font-semibold text-[#0F172A] hover:border-[#2DB5E8]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingProject}
                onClick={handleConfirmDeleteProject}
                className="inline-flex items-center gap-1.5 rounded-md border border-red-700 bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-60"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>{deletingProject ? "Deleting..." : "Delete Project"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sign Out Confirmation Modal (Flat 1px border, NO shadow) */}
      {signOutModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[#0F172A]/35"
            onClick={() => setSignOutModalOpen(false)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="signout-modal-title"
            className="relative z-50 w-full max-w-sm rounded-lg border border-[#DCE3EC] bg-[#FFFFFF] p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="signout-modal-title"
                  className="font-serif text-xl font-semibold text-[#0F172A]"
                >
                  Sign out of Admin Portal?
                </h2>
                <p className="mt-1.5 text-sm text-[#475569]">
                  You will need to enter your admin passcode again to return to
                  the dashboard.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSignOutModalOpen(false)}
                aria-label="Close sign out modal"
                className="rounded-md border border-[#DCE3EC] p-1.5 text-[#475569] hover:text-[#0F172A]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex justify-end gap-2.5 pt-2 border-t border-[#DCE3EC]">
              <button
                type="button"
                onClick={() => setSignOutModalOpen(false)}
                className="rounded-md border border-[#DCE3EC] bg-[#FFFFFF] px-4 py-2 text-sm font-semibold text-[#0F172A] hover:border-[#2DB5E8]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#2DB5E8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1B9ED0]"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Flat Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-md border border-[#2DB5E8] bg-[#2DB5E8] px-4 py-3 text-sm font-medium text-white"
        >
          <Check className="h-4 w-4 text-[#E6C667]" aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
