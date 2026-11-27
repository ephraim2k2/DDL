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
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "Verified" | "Pending Verification"
  >("ALL");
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

  const activeMenuDonation = openMenu
    ? donations.find((d) => d.id === openMenu.id) ?? null
    : null;

  const filtered = donations.filter((d) => {
    const matchesStatus = statusFilter === "ALL" || d.status === statusFilter;
    const matchesSearch =
      !search.trim() ||
      d.donorName.toLowerCase().includes(search.toLowerCase()) ||
      d.id.toLowerCase().includes(search.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const paginatedDonations = filtered.slice(startIdx, startIdx + PAGE_SIZE);

  const verifiedNgn = donations
    .filter((d) => d.currency === "NGN" && d.status === "Verified")
    .reduce((sum, d) => sum + d.amount, 0);

  const pendingNgn = donations
    .filter((d) => d.currency === "NGN" && d.status === "Pending Verification")
    .reduce((sum, d) => sum + d.amount, 0);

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
          onClick={() => {
            void exportDonationsToXlsx(filtered);
          }}
          disabled={filtered.length === 0}
          className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#DCE3EC] bg-[#FFFFFF] px-4 py-2 text-xs sm:text-sm font-semibold text-[#0F172A] hover:border-[#2DB5E8] hover:text-[#2DB5E8] disabled:opacity-45 transition-colors"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          <span>Export Excel</span>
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
            donations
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
            onClick={() => {
              onSendReceipt(activeMenuDonation.id);
              setOpenMenu(null);
            }}
            className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-[#0F172A] hover:bg-[#FAF8F3]"
          >
            <Mail className="h-3.5 w-3.5 text-[#475569]" aria-hidden="true" />
            <span>
              {activeMenuDonation.receiptSent
                ? "Receipt Sent"
                : "Generate & Email Receipt"}
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
