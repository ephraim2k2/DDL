"use client";

import { useEffect, useRef, useState } from "react";
import type { AdminDonation } from "./adminMockData";
import { Check, ChevronDown, Download, Mail, MessageCircle, Search } from "lucide-react";

async function exportDonationsToXlsx(rows: AdminDonation[]): Promise<void> {
  const XLSX = await import("xlsx");
  const sheetRows = rows.map((d) => ({
    "Ref ID": d.id,
    Date: d.date,
    "Donor Name": d.donorName,
    "Donor Email": d.donorEmail,
    "Phone / WhatsApp": d.donorPhone ?? "",
    Project: d.projectTitle,
    Channel: d.channel,
    "Payout Account": d.payoutAccountLabel ?? "",
    Currency: d.currency,
    Amount: d.amount,
    Status: d.status,
    "Receipt Sent": d.receiptSent ? "Yes" : "No",
  }));

  const worksheet = XLSX.utils.json_to_sheet(sheetRows);
  worksheet["!cols"] = [
    { wch: 22 },
    { wch: 14 },
    { wch: 24 },
    { wch: 28 },
    { wch: 18 },
    { wch: 36 },
    { wch: 22 },
    { wch: 28 },
    { wch: 10 },
    { wch: 14 },
    { wch: 20 },
    { wch: 12 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Donations");
  XLSX.writeFile(
    workbook,
    `ddl-donations-${new Date().toISOString().slice(0, 10)}.xlsx`
  );
}

function buildWhatsAppReceiptUrl(d: AdminDonation): string | null {
  if (!d.donorPhone) return null;
  let digits = d.donorPhone.replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("0")) {
    digits = `234${digits.slice(1)}`;
  }
  if (digits.length < 10) return null;
  const formattedAmt =
    d.currency === "NGN"
      ? `₦${d.amount.toLocaleString()}`
      : `$${d.amount.toLocaleString()}`;
  const text = `Thank you, ${d.donorName}, for your generous donation of ${formattedAmt} toward "${d.projectTitle}" with the Daughters of Divine Love (Nigeria).\n\nReference: ${d.id}\nDate: ${d.date}\nStatus: ${d.status}\n\nMay God bless you abundantly.`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

interface DonationsLedgerViewProps {
  donations: AdminDonation[];
  onVerifyDonation: (id: string) => void;
  onSendReceipt: (id: string) => void;
}

export function DonationsLedgerView({
  donations,
  onVerifyDonation,
  onSendReceipt,
}: DonationsLedgerViewProps) {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "Verified" | "Pending Verification"
  >("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 10;
  const [serverRows, setServerRows] = useState<AdminDonation[] | null>(null);
  const [serverTotal, setServerTotal] = useState<number>(0);
  const [serverTotalPages, setServerTotalPages] = useState<number>(1);
  const [serverStats, setServerStats] = useState<{
    verifiedNgn: number;
    pendingNgn: number;
  } | null>(null);
  const [loadingPage, setLoadingPage] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [openMenu, setOpenMenu] = useState<{
    id: string;
    top: number;
    right: number;
    openUp: boolean;
  } | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let active = true;
    async function loadPage() {
      setLoadingPage(true);
      try {
        const params = new URLSearchParams({
          page: String(currentPage),
          limit: String(PAGE_SIZE),
          status: statusFilter,
        });
        if (debouncedSearch) {
          params.set("search", debouncedSearch);
        }
        const res = await fetch(`/api/donations?${params.toString()}`, {
          cache: "no-store",
        });
        if (!res.ok || !active) return;
        const data = (await res.json()) as {
          donations?: AdminDonation[];
          total?: number;
          totalPages?: number;
          stats?: { verifiedNgn: number; pendingNgn: number };
        };
        if (active && Array.isArray(data.donations)) {
          setServerRows(data.donations);
          setServerTotal(data.total ?? data.donations.length);
          setServerTotalPages(Math.max(1, data.totalPages ?? 1));
          if (data.stats) setServerStats(data.stats);
        }
      } catch {
        // Fallback to prop rows on offline/error
      } finally {
        if (active) setLoadingPage(false);
      }
    }
    void loadPage();
    return () => {
      active = false;
    };
  }, [currentPage, statusFilter, debouncedSearch, donations]);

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

  const paginatedDonations = serverRows ?? [];
  const activeMenuDonation = openMenu
    ? paginatedDonations.find((d) => d.id === openMenu.id) ??
      donations.find((d) => d.id === openMenu.id) ??
      null
    : null;

  const totalCount = serverRows !== null ? serverTotal : donations.length;
  const totalPages = serverRows !== null ? serverTotalPages : 1;
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;

  const verifiedNgn =
    serverStats?.verifiedNgn ??
    donations
      .filter((d) => d.currency === "NGN" && d.status === "Verified")
      .reduce((sum, d) => sum + d.amount, 0);

  const pendingNgn =
    serverStats?.pendingNgn ??
    donations
      .filter((d) => d.currency === "NGN" && d.status === "Pending Verification")
      .reduce((sum, d) => sum + d.amount, 0);

  const pageNumbers = (() => {
    const pages: (number | "ellipsis")[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
      return pages;
    }
    pages.push(1);
    if (safePage > 3) pages.push("ellipsis");
    const start = Math.max(2, safePage - 1);
    const end = Math.min(totalPages - 1, safePage + 1);
    for (let i = start; i <= end; i++) pages.push(i);
    if (safePage < totalPages - 2) pages.push("ellipsis");
    pages.push(totalPages);
    return pages;
  })();

  return (
    <div className="space-y-6">
      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 border border-[#DCE3EC] rounded-lg bg-[#FFFFFF] divide-y sm:divide-y-0 sm:divide-x divide-[#DCE3EC]">
        <div className="p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#475569]">
            Verified Paystack Donations (NGN)
          </p>
          <p className="mt-1.5 font-serif text-2xl font-semibold text-[#0F172A] tabular-nums">
            ₦{verifiedNgn.toLocaleString()}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#475569]">
            Pending Verification (NGN)
          </p>
          <p className="mt-1.5 font-serif text-2xl font-semibold text-[#2DB5E8] tabular-nums">
            ₦{pendingNgn.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="rounded-lg border border-[#DCE3EC] bg-[#FFFFFF] p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#475569]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search donor name or reference..."
              aria-label="Search donations"
              className="w-full rounded-md border border-[#DCE3EC] bg-[#FFFFFF] pl-9 pr-3 py-2 text-sm text-[#0F172A] focus:border-[#2DB5E8] focus:bg-[#FFFFFF] focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(
                e.target.value as "ALL" | "Verified" | "Pending Verification"
              );
              setCurrentPage(1);
            }}
            className="rounded-md border border-[#DCE3EC] bg-[#FFFFFF] px-3 py-2 text-xs font-semibold text-[#0F172A]"
          >
            <option value="ALL">All Statuses</option>
            <option value="Verified">Verified</option>
            <option value="Pending Verification">Pending Verification</option>
          </select>
        </div>

        <button
          type="button"
          onClick={async () => {
            setExporting(true);
            try {
              const params = new URLSearchParams({
                page: "1",
                limit: "10000",
                status: statusFilter,
              });
              if (debouncedSearch) {
                params.set("search", debouncedSearch);
              }
              const res = await fetch(`/api/donations?${params.toString()}`, {
                cache: "no-store",
              });
              if (!res.ok) return;
              const data = (await res.json()) as {
                donations?: AdminDonation[];
              };
              if (data.donations && data.donations.length > 0) {
                await exportDonationsToXlsx(data.donations);
              }
            } finally {
              setExporting(false);
            }
          }}
          disabled={totalCount === 0 || exporting}
          className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#DCE3EC] bg-[#FFFFFF] px-4 py-2 text-xs sm:text-sm font-semibold text-[#0F172A] hover:border-[#2DB5E8] hover:text-[#2DB5E8] disabled:opacity-45 transition-colors"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          <span>{exporting ? "Exporting..." : "Export Excel"}</span>
        </button>
      </div>

      {/* Ledger Table */}
      <div className="rounded-lg border border-[#DCE3EC] bg-[#FFFFFF] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#DCE3EC] bg-[#FFFFFF] text-xs font-semibold uppercase tracking-wider text-[#475569]">
              <tr>
                <th className="px-5 py-3.5">Ref ID</th>
                <th className="px-5 py-3.5">Date</th>
                <th className="px-5 py-3.5">Donor</th>
                <th className="px-5 py-3.5">Channel</th>
                <th className="px-5 py-3.5 text-right">Amount</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE3EC]">
              {paginatedDonations.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-10 text-center text-sm text-[#475569]"
                  >
                    No donations match your current filter.
                  </td>
                </tr>
              ) : (
                paginatedDonations.map((d) => (
                <tr key={d.id} className="hover:bg-[#FFFFFF]/60">
                  <td className="px-5 py-4 font-mono text-xs font-semibold text-[#2DB5E8] whitespace-nowrap">
                    {d.id}
                  </td>
                  <td className="px-5 py-4 text-xs text-[#475569] whitespace-nowrap">
                    {d.date}
                  </td>
                  <td className="px-5 py-4">
                    <p className="font-medium text-[#0F172A]">{d.donorName}</p>
                    <p className="text-xs text-[#475569] max-w-[220px] truncate">
                      {d.projectTitle}
                    </p>
                    {d.donorPhone && (
                      <p className="text-[11px] font-mono text-[#64748B]">
                        {d.donorPhone}
                      </p>
                    )}
                  </td>
                  <td className="px-5 py-4 text-xs text-[#475569] whitespace-nowrap">
                    <p>{d.channel}</p>
                    {d.payoutAccountLabel && (
                      <p className="text-[11px] text-[#2DB5E8] font-medium">
                        → {d.payoutAccountLabel}
                      </p>
                    )}
                  </td>
                  <td className="px-5 py-4 text-right font-semibold text-[#0F172A] tabular-nums whitespace-nowrap">
                    {d.currency === "NGN" ? "₦" : "$"}
                    {d.amount.toLocaleString()}
                  </td>
                  <td className="px-5 py-4 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-medium ${
                        d.status === "Verified"
                          ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                          : "bg-amber-50 text-amber-800 border-amber-200"
                      }`}
                    >
                      {d.status === "Verified"
                        ? "Verified"
                        : "Awaiting Confirmation"}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      data-action-menu-trigger="true"
                      aria-haspopup="menu"
                      aria-expanded={openMenu?.id === d.id}
                      aria-label={`Actions for ${d.donorName}`}
                      onClick={(e) => {
                        if (openMenu?.id === d.id) {
                          setOpenMenu(null);
                          return;
                        }
                        const rect = e.currentTarget.getBoundingClientRect();
                        const openUp = rect.bottom + 150 > window.innerHeight;
                        setOpenMenu({
                          id: d.id,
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
                          openMenu?.id === d.id ? "rotate-180" : ""
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </td>
                </tr>
              ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="border-t border-[#DCE3EC] px-5 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-[#FFFFFF]">
          <p className="text-xs text-[#475569] tabular-nums">
            {loadingPage ? (
              "Loading donations..."
            ) : (
              <>
                Showing{" "}
                <span className="font-semibold text-[#0F172A]">
                  {totalCount === 0 ? 0 : startIdx + 1}
                </span>
                –
                <span className="font-semibold text-[#0F172A]">
                  {Math.min(startIdx + PAGE_SIZE, totalCount)}
                </span>{" "}
                of{" "}
                <span className="font-semibold text-[#0F172A]">
                  {totalCount}
                </span>{" "}
                donations
              </>
            )}
          </p>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1 || loadingPage}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="rounded-full border border-[#DCE3EC] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:border-[#2DB5E8] disabled:opacity-45"
            >
              Previous
            </button>
            {pageNumbers.map((item, idx) =>
              item === "ellipsis" ? (
                <span
                  key={`ellipsis-${idx}`}
                  className="px-1.5 text-xs text-[#64748B]"
                >
                  …
                </span>
              ) : (
                <button
                  key={item}
                  type="button"
                  aria-current={item === safePage ? "page" : undefined}
                  onClick={() => setCurrentPage(item)}
                  className={`h-7 min-w-[28px] rounded-full px-2 text-xs font-semibold tabular-nums transition-colors ${
                    item === safePage
                      ? "bg-[#2DB5E8] text-white"
                      : "border border-[#DCE3EC] bg-[#FFFFFF] text-[#475569] hover:border-[#2DB5E8] hover:text-[#0F172A]"
                  }`}
                >
                  {item}
                </button>
              )
            )}
            <button
              type="button"
              disabled={safePage >= totalPages || loadingPage}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-full border border-[#DCE3EC] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:border-[#2DB5E8] disabled:opacity-45"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Donation Actions Dropdown */}
      {openMenu && activeMenuDonation && (
        <div
          ref={menuRef}
          role="menu"
          style={{
            top: openMenu.top,
            right: openMenu.right,
          }}
          className={`fixed z-50 w-56 rounded-lg border border-[#DCE3EC] bg-[#FFFFFF] py-1.5 ${
            openMenu.openUp ? "-translate-y-full" : ""
          }`}
        >
          {activeMenuDonation.status === "Pending Verification" && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onVerifyDonation(activeMenuDonation.id);
                setOpenMenu(null);
              }}
              className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-semibold text-[#2DB5E8] hover:bg-[#FAF8F3]"
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Verify Payment</span>
            </button>
          )}

          {(() => {
            const waUrl = buildWhatsAppReceiptUrl(activeMenuDonation);
            if (!waUrl) return null;
            return (
              <button
                type="button"
                role="menuitem"
                onClick={async () => {
                  const target = activeMenuDonation;
                  setOpenMenu(null);
                  try {
                    const res = await fetch("/api/donations/whatsapp", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ id: target.id }),
                    });
                    const data = (await res.json()) as {
                      sent?: boolean;
                      whatsappUrl?: string;
                    };
                    if (res.ok && data.sent) {
                      onSendReceipt(target.id);
                      return;
                    }
                    window.open(
                      data.whatsappUrl || waUrl,
                      "_blank",
                      "noopener,noreferrer"
                    );
                  } catch {
                    window.open(waUrl, "_blank", "noopener,noreferrer");
                  }
                }}
                className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-semibold text-emerald-800 hover:bg-[#FAF8F3]"
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>WhatsApp Receipt</span>
              </button>
            );
          })()}

          <button
            type="button"
            role="menuitem"
            onClick={async () => {
              const target = activeMenuDonation;
              setOpenMenu(null);
              try {
                const res = await fetch("/api/donations/email", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ id: target.id }),
                });
                const data = (await res.json()) as {
                  sent?: boolean;
                  mailtoUrl?: string;
                };
                if (res.ok && data.sent) {
                  onSendReceipt(target.id);
                  return;
                }
                if (data.mailtoUrl) {
                  window.location.href = data.mailtoUrl;
                }
              } catch {
                // Fallback to marking receipt sent
              }
              onSendReceipt(target.id);
            }}
            className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-[#0F172A] hover:bg-[#FAF8F3]"
          >
            <Mail className="h-3.5 w-3.5 text-[#475569]" aria-hidden="true" />
            <span>
              {activeMenuDonation.receiptSent
                ? "Resend Email Receipt"
                : "Send Email Receipt"}
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
