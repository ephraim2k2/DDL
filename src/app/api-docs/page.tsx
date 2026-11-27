"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ChevronDown, ExternalLink, Play } from "lucide-react";

interface EndpointSpec {
  id: string;
  tag: string;
  method: "GET" | "POST" | "PATCH" | "DELETE";
  path: string;
  summary: string;
  defaultBody?: string;
}

const ENDPOINTS: EndpointSpec[] = [
  {
    id: "auth-get",
    tag: "Admin Auth",
    method: "GET",
    path: "/api/admin/auth",
    summary: "Check current admin HTTP-only session cookie",
  },
  {
    id: "auth-post",
    tag: "Admin Auth",
    method: "POST",
    path: "/api/admin/auth",
    summary: "Sign in with admin email and password (sets ddl_admin_session cookie)",
    defaultBody: JSON.stringify(
      { email: "ddldevoff@gmail.com", password: "DDL1969" },
      null,
      2
    ),
  },
  {
    id: "auth-delete",
    tag: "Admin Auth",
    method: "DELETE",
    path: "/api/admin/auth",
    summary: "Sign out and clear the admin session cookie",
  },
  {
    id: "projects-get",
    tag: "Projects",
    method: "GET",
    path: "/api/projects",
    summary: "List all projects & ministries stored in data/portal-db.json",
  },
  {
    id: "projects-post",
    tag: "Projects",
    method: "POST",
    path: "/api/projects",
    summary: "Create a new project or ministry",
    defaultBody: JSON.stringify(
      {
        title: "Clean Water Borehole, Abakpa",
        category: "Empowerment & Social Projects",
        summary: "Providing clean drinking water for rural households.",
        targetNgn: 6500000,
        raisedNgn: 0,
      },
      null,
      2
    ),
  },
  {
    id: "projects-patch",
    tag: "Projects",
    method: "PATCH",
    path: "/api/projects",
    summary: "Update an existing project or toggle Published / Draft status",
    defaultBody: JSON.stringify(
      { id: "adm-proj-1", status: "Published" },
      null,
      2
    ),
  },
  {
    id: "appeals-get",
    tag: "Appeals",
    method: "GET",
    path: "/api/appeals",
    summary: "Fetch featured Generalate Urgent Appeal details and pin status",
  },
  {
    id: "appeals-patch",
    tag: "Appeals",
    method: "PATCH",
    path: "/api/appeals",
    summary: "Update Urgent Appeal target/raised NGN or toggle homepage pin",
    defaultBody: JSON.stringify(
      { targetNgn: 45000000, raisedNgn: 28800000, pinned: true },
      null,
      2
    ),
  },
  {
    id: "donations-get",
    tag: "Donations",
    method: "GET",
    path: "/api/donations",
    summary: "List all recorded online gifts & offline bank deposits",
  },
  {
    id: "donations-post",
    tag: "Donations",
    method: "POST",
    path: "/api/donations",
    summary: "Record a new donation and generate a DDL reference ID",
    defaultBody: JSON.stringify(
      {
        donorName: "Dr. Adaobi Nwachukwu",
        donorEmail: "adaobi@example.com",
        projectTitle:
          "Retirement Home (Generalate) for Elderly & Infirm Sisters",
        currency: "NGN",
        amount: 25000,
        channel: "Paystack Card",
      },
      null,
      2
    ),
  },
  {
    id: "donations-patch",
    tag: "Donations",
    method: "PATCH",
    path: "/api/donations",
    summary: "Verify a donation or mark official receipt as sent",
    defaultBody: JSON.stringify(
      { id: "DDL-NGN-1234", status: "Verified", receiptSent: true },
      null,
      2
    ),
  },
  {
    id: "contact-get",
    tag: "Contact",
    method: "GET",
    path: "/api/contact",
    summary: "List all submitted contact inquiries",
  },
  {
    id: "contact-post",
    tag: "Contact",
    method: "POST",
    path: "/api/contact",
    summary: "Submit a new contact inquiry from the portal",
    defaultBody: JSON.stringify(
      {
        name: "Chidi Okafor",
        email: "chidi@example.com",
        phone: "08037717508",
        topic: "Project Sponsorship & Partnership",
        message: "We would like to support the rural healthcare clinic.",
      },
      null,
      2
    ),
  },
  {
    id: "portal-get",
    tag: "Portal",
    method: "GET",
    path: "/api/portal",
    summary:
      "Fetch Appeal, 12 Regions, News, Congregational Prayer, FAQs & Settings",
  },
  {
    id: "portal-patch",
    tag: "Portal",
    method: "PATCH",
    path: "/api/portal",
    summary:
      "Update Appeal, Regions, News, Prayer text, FAQs, or Portal Settings",
    defaultBody: JSON.stringify(
      {
        prayerText:
          "Lord Jesus Christ, Divine Love Incarnate, bless the Daughters of Divine Love and all benefactors.",
      },
      null,
      2
    ),
  },
];

const METHOD_STYLES: Record<EndpointSpec["method"], string> = {
  GET: "border-emerald-200 bg-emerald-50 text-emerald-800",
  POST: "border-blue-200 bg-blue-50 text-[#004080]",
  PATCH: "border-amber-200 bg-amber-50 text-amber-800",
  DELETE: "border-rose-200 bg-rose-50 text-rose-800",
};

export default function SwaggerDocsPage() {
  const [bodies, setBodies] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      ENDPOINTS.filter((e) => e.defaultBody).map((e) => [e.id, e.defaultBody!])
    )
  );
  const [responses, setResponses] = useState<
    Record<string, { status: number; body: string }>
  >({});
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [authState, setAuthState] = useState<"checking" | "authed" | "denied">(
    "checking"
  );
  const docsMainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/auth")
      .then((res) => res.json())
      .then((data: { authenticated?: boolean }) => {
        if (!active) return;
        setAuthState(data.authenticated ? "authed" : "denied");
      })
      .catch(() => {
        if (active) setAuthState("denied");
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const main = docsMainRef.current;
    if (!main) return;

    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const ctx = gsap.context(() => {
        gsap.from("[data-docs-animate]", {
          y: 8,
          opacity: 0,
          duration: 0.3,
          stagger: 0.04,
          ease: "power2.out",
          clearProps: "transform,opacity",
        });
      }, main);
      return () => ctx.revert();
    });
    return () => mm.revert();
  }, []);

  const runEndpoint = async (ep: EndpointSpec) => {
    setLoadingId(ep.id);
    try {
      const init: RequestInit = { method: ep.method };
      if (ep.method === "POST" || ep.method === "PATCH") {
        init.headers = { "Content-Type": "application/json" };
        init.body = bodies[ep.id] || "{}";
      }
      const res = await fetch(ep.path, init);
      const text = await res.text();
      let formatted = text;
      try {
        formatted = JSON.stringify(JSON.parse(text), null, 2);
      } catch {
        // Keep raw text if not JSON
      }
      setResponses((prev) => ({
        ...prev,
        [ep.id]: { status: res.status, body: formatted },
      }));
    } catch (err) {
      setResponses((prev) => ({
        ...prev,
        [ep.id]: {
          status: 500,
          body: err instanceof Error ? err.message : "Request failed",
        },
      }));
    } finally {
      setLoadingId(null);
    }
  };

  const tags = Array.from(new Set(ENDPOINTS.map((e) => e.tag)));

  if (authState !== "authed") {
    return (
      <div className="min-h-screen bg-[#FAF8F3] text-[#0F172A] flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-2xl border border-[#DCE3EC] bg-[#FFFFFF] p-7 text-center space-y-4">
          <h1 className="text-lg font-semibold text-[#0F172A]">
            {authState === "checking"
              ? "Verifying Admin Session..."
              : "Admin Authentication Required"}
          </h1>
          <p className="text-xs sm:text-sm text-[#475569]">
            {authState === "checking"
              ? "Checking your Development Office session."
              : "API documentation is restricted to authenticated Development Office administrators."}
          </p>
          {authState === "denied" && (
            <Link
              href="/admin"
              className="inline-flex items-center justify-center rounded-full bg-[#002B5C] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#004080] transition-colors"
            >
              Sign in at Admin Portal
            </Link>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8F3] text-[#0F172A]">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 border-b border-[#DCE3EC] bg-[#FFFFFF]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Image
              src="/images/ddl-logo.png"
              alt="DDL Crest"
              width={40}
              height={28}
              className="h-8 w-auto object-contain"
            />
            <div>
              <h1 className="font-serif text-base sm:text-lg font-semibold text-[#0F172A]">
                DDL API Swagger Explorer
              </h1>
              <p className="text-xs text-[#475569]">OpenAPI 3.0.3 • v1.0.0</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <a
              href="/api/openapi"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md border border-[#DCE3EC] bg-[#FAF8F3] px-3.5 py-2 text-xs font-semibold text-[#004080] hover:border-[#004080]"
            >
              <span>openapi.json</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-md bg-[#004080] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#003163]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Admin Portal</span>
            </Link>
          </div>
        </div>
      </header>

      <main
        ref={docsMainRef}
        className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 space-y-10"
      >
        <div
          data-docs-animate
          className="rounded-lg border border-[#DCE3EC] bg-[#FFFFFF] p-6 space-y-2"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-[#004080]">
            Interactive REST Documentation
          </p>
          <h2 className="font-serif text-2xl font-semibold text-[#0F172A]">
            Daughters of Divine Love — Backend Endpoints
          </h2>
          <p className="text-sm text-[#475569]">
            Expand any endpoint below and click <strong>Execute</strong> to test
            live requests against <code className="font-mono">/api/*</code>{" "}
            and <code className="font-mono">data/portal-db.json</code>.
          </p>
        </div>

        {tags.map((tag) => (
          <section key={tag} data-docs-animate className="space-y-3">
            <h3 className="font-serif text-xl font-semibold text-[#0F172A] border-b border-[#DCE3EC] pb-2">
              {tag}
            </h3>

            <div className="space-y-3">
              {ENDPOINTS.filter((e) => e.tag === tag).map((ep) => {
                const resp = responses[ep.id];
                return (
                  <details
                    key={ep.id}
                    className="group rounded-lg border border-[#DCE3EC] bg-[#FFFFFF]"
                  >
                    <summary className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 cursor-pointer list-none">
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`inline-block w-16 text-center rounded-md border px-2 py-1 font-mono text-xs font-bold ${
                            METHOD_STYLES[ep.method]
                          }`}
                        >
                          {ep.method}
                        </span>
                        <code className="font-mono text-sm font-semibold text-[#0F172A]">
                          {ep.path}
                        </code>
                        <span className="text-xs sm:text-sm text-[#475569] truncate">
                          — {ep.summary}
                        </span>
                      </div>
                      <ChevronDown
                        className="h-4 w-4 text-[#475569] transition-transform group-open:rotate-180 shrink-0"
                        aria-hidden="true"
                      />
                    </summary>

                    <div className="border-t border-[#DCE3EC] bg-[#FAF8F3] p-5 space-y-4">
                      {(ep.method === "POST" || ep.method === "PATCH") && (
                        <div className="space-y-1.5">
                          <label
                            htmlFor={`body-${ep.id}`}
                            className="block text-xs font-semibold uppercase tracking-wider text-[#475569]"
                          >
                            Request Body (application/json)
                          </label>
                          <textarea
                            id={`body-${ep.id}`}
                            rows={6}
                            value={bodies[ep.id] || ""}
                            onChange={(e) =>
                              setBodies((prev) => ({
                                ...prev,
                                [ep.id]: e.target.value,
                              }))
                            }
                            className="w-full rounded-md border border-[#DCE3EC] bg-[#FFFFFF] p-3 font-mono text-xs text-[#0F172A] focus:border-[#004080] focus:outline-none"
                          />
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => runEndpoint(ep)}
                        disabled={loadingId === ep.id}
                        className="inline-flex items-center gap-1.5 rounded-md bg-[#004080] px-4 py-2 text-xs font-semibold text-white hover:bg-[#003163] disabled:opacity-60"
                      >
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {loadingId === ep.id ? "Running..." : "Execute"}
                        </span>
                      </button>

                      {resp && (
                        <div className="space-y-1.5">
                          <p className="text-xs font-semibold text-[#0F172A]">
                            Response Status:{" "}
                            <span className="font-mono text-[#004080]">
                              {resp.status}
                            </span>
                          </p>
                          <pre className="max-h-72 overflow-auto rounded-md border border-[#DCE3EC] bg-[#0F172A] p-4 font-mono text-xs text-[#F8FAFC]">
                            {resp.body}
                          </pre>
                        </div>
                      )}
                    </div>
                  </details>
                );
              })}
            </div>
          </section>
        ))}
      </main>
    </div>
  );
}
