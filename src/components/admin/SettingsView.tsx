"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { PayoutAccount } from "./adminMockData";
import {
  Building2,
  Check,
  ClipboardList,
  Eye,
  EyeOff,
  KeyRound,
  Landmark,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";

interface SettingsViewProps {
  onNotify: (msg: string) => void;
  payoutAccounts?: PayoutAccount[];
  onPayoutAccountsChange?: (accounts: PayoutAccount[]) => void;
}

interface SafeAdminAccount {
  id: string;
  name: string;
  email: string;
  role: "owner" | "admin";
  createdAt: string;
}

interface AuditLogEntry {
  id: string;
  actorId: string;
  actorName: string;
  actorEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
  createdAt: string;
}

export function SettingsView({
  onNotify,
  payoutAccounts: externalPayoutAccounts,
  onPayoutAccountsChange,
}: SettingsViewProps) {
  const [activeTab, setActiveTab] = useState<
    "security" | "payouts" | "portal" | "audit"
  >("security");
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [loadingAudit, setLoadingAudit] = useState(false);

  useEffect(() => {
    if (activeTab !== "audit") return;
    let active = true;
    fetch("/api/admin/audit?limit=100", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { logs?: AuditLogEntry[] } | null) => {
        if (active && data?.logs) setAuditLogs(data.logs);
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setLoadingAudit(false);
      });
    return () => {
      active = false;
    };
  }, [activeTab]);

  // Payout Bank Accounts State
  const [localPayoutAccounts, setLocalPayoutAccounts] = useState<
    PayoutAccount[]
  >(externalPayoutAccounts ?? []);
  const payoutAccounts = externalPayoutAccounts ?? localPayoutAccounts;
  const onPayoutAccountsChangeRef = useRef(onPayoutAccountsChange);
  useEffect(() => {
    onPayoutAccountsChangeRef.current = onPayoutAccountsChange;
  }, [onPayoutAccountsChange]);
  const updatePayoutAccounts = (next: PayoutAccount[]) => {
    setLocalPayoutAccounts(next);
    onPayoutAccountsChangeRef.current?.(next);
  };
  const [banks, setBanks] = useState<Array<{ name: string; code: string }>>([]);
  const [paystackReady, setPaystackReady] = useState(true);
  const [payoutLabel, setPayoutLabel] = useState("");
  const [payoutBankCode, setPayoutBankCode] = useState("");
  const [payoutBankName, setPayoutBankName] = useState("");
  const [payoutAccountNumber, setPayoutAccountNumber] = useState("");
  const [payoutAccountName, setPayoutAccountName] = useState("");
  const [payoutSubaccountCode, setPayoutSubaccountCode] = useState("");
  const [payoutIsDefault, setPayoutIsDefault] = useState(false);
  const [resolvingAccount, setResolvingAccount] = useState(false);
  const [savingPayout, setSavingPayout] = useState(false);
  const [payoutError, setPayoutError] = useState<string | null>(null);

  // Accounts & Security State
  const [currentUser, setCurrentUser] = useState<SafeAdminAccount | null>(null);
  const [accounts, setAccounts] = useState<SafeAdminAccount[]>([]);
  const [loadingAccounts, setLoadingAccounts] = useState(true);

  // Change Password Form
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [pwSubmitting, setPwSubmitting] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);

  // Create Account Form
  const [newAccName, setNewAccName] = useState("");
  const [newAccEmail, setNewAccEmail] = useState("");
  const [newAccPassword, setNewAccPassword] = useState("");
  const [showNewAccPw, setShowNewAccPw] = useState(false);
  const [creatingAcc, setCreatingAcc] = useState(false);
  const [accError, setAccError] = useState<string | null>(null);
  const [accountToDelete, setAccountToDelete] =
    useState<SafeAdminAccount | null>(null);
  const [deletingAccount, setDeletingAccount] = useState(false);

  // Portal & Bank Settings State
  const [address, setAddress] = useState(
    "P.O. Box 546, Abakpa, Enugu, Enugu State, Nigeria"
  );
  const [phones, setPhones] = useState("08037717508, 08104629455");
  const [email, setEmail] = useState("ddldevoff@gmail.com");
  const [showLocalBank, setShowLocalBank] = useState(false);
  const [superiorGeneral, setSuperiorGeneral] = useState(
    "Rev. Mother Mary Anastasia Dike"
  );
  const [devOfficeStaff, setDevOfficeStaff] = useState(
    "Sr. Mary Diana Eneduanya (since 2021)"
  );
  const [savingPortal, setSavingPortal] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadSettingsData() {
      try {
        const [accRes, portalRes, payoutRes, banksRes] = await Promise.all([
          fetch("/api/admin/accounts", { cache: "no-store" }),
          fetch("/api/portal", { cache: "no-store" }),
          fetch("/api/admin/payout-accounts", { cache: "no-store" }),
          fetch("/api/admin/payout-accounts?banks=1", { cache: "no-store" }),
        ]);
        if (!active) return;
        if (payoutRes.ok) {
          const data = (await payoutRes.json()) as {
            payoutAccounts?: PayoutAccount[];
            paystackConfigured?: boolean;
          };
          if (data.payoutAccounts) {
            setLocalPayoutAccounts(data.payoutAccounts);
            onPayoutAccountsChangeRef.current?.(data.payoutAccounts);
          }
          if (typeof data.paystackConfigured === "boolean") {
            setPaystackReady(data.paystackConfigured);
          }
        }
        if (banksRes.ok) {
          const data = (await banksRes.json()) as {
            banks?: Array<{ name: string; code: string }>;
          };
          if (data.banks) setBanks(data.banks);
        }
        if (!active) return;

        if (accRes.ok) {
          const data = (await accRes.json()) as {
            currentUser?: SafeAdminAccount;
            accounts?: SafeAdminAccount[];
          };
          if (data.currentUser) setCurrentUser(data.currentUser);
          if (data.accounts) setAccounts(data.accounts);
        }

        if (portalRes.ok) {
          const data = (await portalRes.json()) as {
            settings?: {
              address?: string;
              phones?: string;
              email?: string;
              showLocalBank?: boolean;
              superiorGeneral?: string;
              devOfficeStaff?: string;
            };
          };
          if (data.settings) {
            if (data.settings.address) setAddress(data.settings.address);
            if (data.settings.phones) setPhones(data.settings.phones);
            if (data.settings.email) setEmail(data.settings.email);
            if (typeof data.settings.showLocalBank === "boolean")
              setShowLocalBank(data.settings.showLocalBank);
            if (data.settings.superiorGeneral)
              setSuperiorGeneral(data.settings.superiorGeneral);
            if (data.settings.devOfficeStaff)
              setDevOfficeStaff(data.settings.devOfficeStaff);
          }
        }
      } catch {
        // Retain defaults on network error
      } finally {
        if (active) setLoadingAccounts(false);
      }
    }
    loadSettingsData();
    return () => {
      active = false;
    };
  }, []);

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPwError(null);

    if (newPassword.trim().length < 6) {
      setPwError("New password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError("New password and confirmation do not match.");
      return;
    }

    setPwSubmitting(true);
    try {
      const res = await fetch("/api/admin/accounts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword,
          newPassword: newPassword.trim(),
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setPwError(data.error ?? "Failed to update password.");
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      onNotify("Your password has been updated.");
    } catch {
      setPwError("Network error while updating password.");
    } finally {
      setPwSubmitting(false);
    }
  };

  const handleCreateAccount = async (e: FormEvent) => {
    e.preventDefault();
    setAccError(null);

    if (newAccPassword.trim().length < 6) {
      setAccError("Password must be at least 6 characters.");
      return;
    }

    setCreatingAcc(true);
    try {
      const res = await fetch("/api/admin/accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newAccName.trim(),
          email: newAccEmail.trim(),
          password: newAccPassword.trim(),
        }),
      });
      const data = (await res.json()) as {
        account?: SafeAdminAccount;
        error?: string;
      };
      if (!res.ok || !data.account) {
        setAccError(data.error ?? "Could not create account.");
        return;
      }
      setAccounts((prev) => [...prev, data.account!]);
      setNewAccName("");
      setNewAccEmail("");
      setNewAccPassword("");
      onNotify(`Created login credentials for ${data.account.email}.`);
    } catch {
      setAccError("Network error while creating account.");
    } finally {
      setCreatingAcc(false);
    }
  };

  const handleConfirmDeleteAccount = async () => {
    if (!accountToDelete || accountToDelete.role === "owner") return;
    const target = accountToDelete;
    setDeletingAccount(true);
    try {
      const res = await fetch(
        `/api/admin/accounts?id=${encodeURIComponent(target.id)}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        setAccounts((prev) => prev.filter((item) => item.id !== target.id));
        onNotify(`Deleted account ${target.email}.`);
      } else {
        const data = (await res.json()) as { error?: string };
        onNotify(data.error ?? "Unable to delete account.");
      }
    } catch {
      onNotify("Network error while deleting account.");
    } finally {
      setDeletingAccount(false);
      setAccountToDelete(null);
    }
  };

  const handleSavePortal = async (e: FormEvent) => {
    e.preventDefault();
    setSavingPortal(true);
    try {
      await fetch("/api/portal", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          settings: {
            address,
            phones,
            email,
            showLocalBank,
            showIntlBank: false,
            enableSocialLinks: false,
            superiorGeneral,
            devOfficeStaff,
          },
        }),
      });
      onNotify("Portal settings and bank visibility saved.");
    } catch {
      onNotify("Network error while saving portal settings.");
    } finally {
      setSavingPortal(false);
    }
  };

  const handleResolveAccount = async () => {
    setPayoutError(null);
    if (!/^\d{10}$/.test(payoutAccountNumber.trim()) || !payoutBankCode) {
      setPayoutError("Select a bank and enter a 10-digit account number first.");
      return;
    }
    setResolvingAccount(true);
    try {
      const qs = new URLSearchParams({
        resolve: "1",
        accountNumber: payoutAccountNumber.trim(),
        bankCode: payoutBankCode,
      });
      const res = await fetch(`/api/admin/payout-accounts?${qs.toString()}`);
      const data = (await res.json()) as {
        accountName?: string;
        error?: string;
      };
      if (!res.ok || !data.accountName) {
        setPayoutError(data.error ?? "Unable to verify account name.");
        return;
      }
      setPayoutAccountName(data.accountName);
      onNotify(`Verified account: ${data.accountName}`);
    } catch {
      setPayoutError("Network error while verifying account.");
    } finally {
      setResolvingAccount(false);
    }
  };

  const handleAddPayoutAccount = async (e: FormEvent) => {
    e.preventDefault();
    setPayoutError(null);
    const resolvedBankName =
      banks.find((b) => b.code === payoutBankCode)?.name || payoutBankName.trim();
    if (
      !payoutLabel.trim() ||
      !resolvedBankName ||
      !/^\d{10}$/.test(payoutAccountNumber.trim())
    ) {
      setPayoutError(
        "Label, bank, and a 10-digit NUBAN account number are required."
      );
      return;
    }

    setSavingPayout(true);
    try {
      const res = await fetch("/api/admin/payout-accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: payoutLabel.trim(),
          bankName: resolvedBankName,
          bankCode: payoutBankCode,
          accountNumber: payoutAccountNumber.trim(),
          accountName: payoutAccountName.trim() || undefined,
          subaccountCode: payoutSubaccountCode.trim() || undefined,
          isDefault: payoutIsDefault,
        }),
      });
      const data = (await res.json()) as {
        payoutAccounts?: PayoutAccount[];
        payoutAccount?: PayoutAccount;
        error?: string;
      };
      if (!res.ok || !data.payoutAccounts) {
        setPayoutError(data.error ?? "Could not save payout account.");
        return;
      }
      updatePayoutAccounts(data.payoutAccounts);
      setPayoutLabel("");
      setPayoutBankCode("");
      setPayoutBankName("");
      setPayoutAccountNumber("");
      setPayoutAccountName("");
      setPayoutSubaccountCode("");
      setPayoutIsDefault(false);
      onNotify(
        `Added payout account “${data.payoutAccount?.label ?? "Bank Account"}”.`
      );
    } catch {
      setPayoutError("Network error while saving payout account.");
    } finally {
      setSavingPayout(false);
    }
  };

  const handleSetDefaultPayout = async (id: string) => {
    try {
      const res = await fetch("/api/admin/payout-accounts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, isDefault: true }),
      });
      const data = (await res.json()) as { payoutAccounts?: PayoutAccount[] };
      if (res.ok && data.payoutAccounts) {
        updatePayoutAccounts(data.payoutAccounts);
        onNotify("Updated default Paystack payout account.");
      }
    } catch {
      onNotify("Unable to update default payout account.");
    }
  };

  const handleDeletePayout = async (id: string) => {
    try {
      const res = await fetch(
        `/api/admin/payout-accounts?id=${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      const data = (await res.json()) as { payoutAccounts?: PayoutAccount[] };
      if (res.ok && data.payoutAccounts) {
        updatePayoutAccounts(data.payoutAccounts);
        onNotify("Removed payout account.");
      }
    } catch {
      onNotify("Unable to remove payout account.");
    }
  };

  const isOwner = currentUser?.role === "owner";

  return (
    <div className="space-y-5">
      {/* Sub-navigation Pill Switcher */}
      <div className="inline-flex flex-wrap rounded-full border border-[#DCE3EC] bg-[#FFFFFF] p-1">
        <button
          type="button"
          onClick={() => setActiveTab("security")}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
            activeTab === "security"
              ? "bg-[#2DB5E8] text-white"
              : "text-[#475569] hover:text-[#0F172A]"
          }`}
        >
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Account &amp; Access</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("payouts")}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
            activeTab === "payouts"
              ? "bg-[#2DB5E8] text-white"
              : "text-[#475569] hover:text-[#0F172A]"
          }`}
        >
          <Landmark className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Payout Accounts</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("portal")}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
            activeTab === "portal"
              ? "bg-[#2DB5E8] text-white"
              : "text-[#475569] hover:text-[#0F172A]"
          }`}
        >
          <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Portal &amp; Bank Info</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setLoadingAudit(true);
            setActiveTab("audit");
          }}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
            activeTab === "audit"
              ? "bg-[#2DB5E8] text-white"
              : "text-[#475569] hover:text-[#0F172A]"
          }`}
        >
          <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Audit Log</span>
        </button>
      </div>

      {activeTab === "security" && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-start">
          {/* Left: Change Password Card */}
          <div className="lg:col-span-5 rounded-2xl border border-[#DCE3EC] bg-[#FFFFFF] p-6 space-y-5">
            <div className="flex items-start justify-between gap-3 border-b border-[#DCE3EC] pb-4">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#DCE3EC] bg-[#FAF8F3] text-[#2DB5E8]">
                  <KeyRound className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-base font-semibold text-[#0F172A]">
                    Change Password
                  </h2>
                  <p className="text-xs text-[#475569]">
                    {currentUser
                      ? `Signed in as ${currentUser.email}`
                      : "Update your login password"}
                  </p>
                </div>
              </div>
            </div>

            <form onSubmit={handleChangePassword} className="space-y-3.5">
              <div className="space-y-1">
                <label
                  htmlFor="pw-current"
                  className="block text-xs font-semibold text-[#475569]"
                >
                  Current Password
                </label>
                <div className="relative">
                  <input
                    id="pw-current"
                    type={showCurrentPw ? "text" : "password"}
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter current password"
                    className="w-full rounded-xl border border-[#DCE3EC] bg-[#FAF8F3] pl-3.5 pr-10 py-2.5 text-sm text-[#0F172A] focus:border-[#2DB5E8] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPw((p) => !p)}
                    aria-label={
                      showCurrentPw ? "Hide current password" : "Show current password"
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#475569] hover:text-[#0F172A]"
                  >
                    {showCurrentPw ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="pw-new"
                  className="block text-xs font-semibold text-[#475569]"
                >
                  New Password
                </label>
                <div className="relative">
                  <input
                    id="pw-new"
                    type={showNewPw ? "text" : "password"}
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full rounded-xl border border-[#DCE3EC] bg-[#FAF8F3] pl-3.5 pr-10 py-2.5 text-sm text-[#0F172A] focus:border-[#2DB5E8] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPw((p) => !p)}
                    aria-label={
                      showNewPw ? "Hide new password" : "Show new password"
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#475569] hover:text-[#0F172A]"
                  >
                    {showNewPw ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="pw-confirm"
                  className="block text-xs font-semibold text-[#475569]"
                >
                  Confirm New Password
                </label>
                <input
                  id="pw-confirm"
                  type={showNewPw ? "text" : "password"}
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="w-full rounded-xl border border-[#DCE3EC] bg-[#FAF8F3] px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#2DB5E8] focus:bg-[#FFFFFF] focus:outline-none"
                />
              </div>

              {pwError && (
                <p role="alert" className="text-xs font-medium text-red-700">
                  {pwError}
                </p>
              )}

              <button
                type="submit"
                disabled={pwSubmitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#2DB5E8] px-5 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#1B9ED0] disabled:opacity-60 transition-colors"
              >
                <KeyRound className="h-4 w-4" aria-hidden="true" />
                <span>{pwSubmitting ? "Updating..." : "Update Password"}</span>
              </button>
            </form>
          </div>

          {/* Right: Admin Accounts & Create Credentials */}
          <div className="lg:col-span-7 space-y-4">
            {/* Existing Accounts List */}
            <div className="rounded-2xl border border-[#DCE3EC] bg-[#FFFFFF] overflow-hidden">
              <div className="border-b border-[#DCE3EC] px-6 py-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Users
                    className="h-4 w-4 text-[#2DB5E8]"
                    aria-hidden="true"
                  />
                  <h2 className="text-base font-semibold text-[#0F172A]">
                    Admin Accounts
                  </h2>
                </div>
                <span className="text-xs font-medium text-[#475569]">
                  {accounts.length}{" "}
                  {accounts.length === 1 ? "account" : "accounts"}
                </span>
              </div>

              {loadingAccounts ? (
                <div className="p-6 text-xs text-[#475569]">
                  Loading accounts...
                </div>
              ) : (
                <div className="divide-y divide-[#DCE3EC]">
                  {accounts.map((acc) => {
                    const isPrimary = acc.role === "owner";
                    const isMe = currentUser?.id === acc.id;
                    return (
                      <div
                        key={acc.id}
                        className="px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                              isPrimary
                                ? "bg-[#1B9ED0] text-white"
                                : "border border-[#DCE3EC] bg-[#FAF8F3] text-[#2DB5E8]"
                            }`}
                          >
                            {acc.name.charAt(0).toUpperCase()}
                          </span>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-sm font-semibold text-[#0F172A] truncate">
                                {acc.name}
                              </p>
                              <span
                                className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${
                                  isPrimary
                                    ? "border-[#1B9ED0] bg-[#1B9ED0] text-white"
                                    : "border-[#DCE3EC] bg-[#F4F7FA] text-[#475569]"
                                }`}
                              >
                                {isPrimary ? "Primary Owner" : "Admin"}
                              </span>
                              {isMe && (
                                <span className="text-[10px] font-semibold text-[#2DB5E8]">
                                  (You)
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-[#475569] truncate">
                              {acc.email} &bull; {acc.createdAt}
                            </p>
                          </div>
                        </div>

                        {isOwner && !isPrimary && (
                          <button
                            type="button"
                            onClick={() => setAccountToDelete(acc)}
                            className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 self-start sm:self-center"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Delete</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Create Login Credentials Card (Owner Only) */}
            {isOwner ? (
              <div className="rounded-2xl border border-[#DCE3EC] bg-[#FFFFFF] p-6 space-y-4">
                <div className="flex items-center gap-2.5 border-b border-[#DCE3EC] pb-3">
                  <UserPlus
                    className="h-4 w-4 text-[#2DB5E8]"
                    aria-hidden="true"
                  />
                  <div>
                    <h3 className="text-base font-semibold text-[#0F172A]">
                      Create Login Credentials
                    </h3>
                    <p className="text-xs text-[#475569]">
                      Add another admin account. Created accounts cannot delete
                      the Primary Owner.
                    </p>
                  </div>
                </div>

                <form
                  onSubmit={handleCreateAccount}
                  className="grid grid-cols-1 sm:grid-cols-2 gap-3.5"
                >
                  <div className="space-y-1">
                    <label
                      htmlFor="new-acc-name"
                      className="block text-xs font-semibold text-[#475569]"
                    >
                      Full Name
                    </label>
                    <input
                      id="new-acc-name"
                      type="text"
                      required
                      value={newAccName}
                      onChange={(e) => setNewAccName(e.target.value)}
                      placeholder="e.g. Sr. Grace Okafor"
                      className="w-full rounded-xl border border-[#DCE3EC] bg-[#FAF8F3] px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#2DB5E8] focus:bg-[#FFFFFF] focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="new-acc-email"
                      className="block text-xs font-semibold text-[#475569]"
                    >
                      Login Email
                    </label>
                    <input
                      id="new-acc-email"
                      type="email"
                      required
                      value={newAccEmail}
                      onChange={(e) => setNewAccEmail(e.target.value)}
                      placeholder="staff@ddl-nigeria.org"
                      className="w-full rounded-xl border border-[#DCE3EC] bg-[#FAF8F3] px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#2DB5E8] focus:bg-[#FFFFFF] focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-2 space-y-1">
                    <label
                      htmlFor="new-acc-password"
                      className="block text-xs font-semibold text-[#475569]"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <input
                        id="new-acc-password"
                        type={showNewAccPw ? "text" : "password"}
                        required
                        minLength={6}
                        value={newAccPassword}
                        onChange={(e) => setNewAccPassword(e.target.value)}
                        placeholder="Minimum 6 characters"
                        className="w-full rounded-xl border border-[#DCE3EC] bg-[#FAF8F3] pl-3.5 pr-10 py-2.5 text-sm text-[#0F172A] focus:border-[#2DB5E8] focus:bg-[#FFFFFF] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewAccPw((p) => !p)}
                        aria-label={
                          showNewAccPw ? "Hide password" : "Show password"
                        }
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#475569] hover:text-[#0F172A]"
                      >
                        {showNewAccPw ? (
                          <EyeOff className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>

                  {accError && (
                    <p
                      role="alert"
                      className="sm:col-span-2 text-xs font-medium text-red-700"
                    >
                      {accError}
                    </p>
                  )}

                  <div className="sm:col-span-2 flex justify-end pt-1">
                    <button
                      type="submit"
                      disabled={creatingAcc}
                      className="inline-flex items-center gap-2 rounded-full bg-[#1B9ED0] px-5 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#2DB5E8] disabled:opacity-60 transition-colors"
                    >
                      <UserPlus className="h-4 w-4" aria-hidden="true" />
                      <span>
                        {creatingAcc ? "Creating..." : "Create Account"}
                      </span>
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              <div className="rounded-2xl border border-[#DCE3EC] bg-[#FFFFFF] p-5 text-xs text-[#475569]">
                You are signed in with a delegated admin account. Only the{" "}
                <strong className="text-[#0F172A]">Primary Owner</strong> can
                create or delete admin accounts.
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === "payouts" && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-start">
          {/* Left: Configured Paystack Settlement Accounts */}
          <div className="lg:col-span-7 rounded-2xl border border-[#DCE3EC] bg-[#FFFFFF] p-6 space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-[#DCE3EC] pb-4">
              <div>
                <h2 className="text-base font-semibold text-[#0F172A]">
                  Paystack Settlement Accounts
                </h2>
                <p className="text-xs text-[#475569] mt-0.5">
                  Configure bank accounts where Paystack settles collected
                  donations. Tie any account to a specific project in{" "}
                  <span className="font-semibold text-[#2DB5E8]">Projects</span>
                  , or set a default account for all donations.
                </p>
              </div>
              <span className="shrink-0 rounded-full border border-[#DCE3EC] bg-[#FAF8F3] px-3 py-1 text-[11px] font-semibold text-[#475569] tabular-nums">
                {payoutAccounts.length}{" "}
                {payoutAccounts.length === 1 ? "account" : "accounts"}
              </span>
            </div>

            {payoutAccounts.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#DCE3EC] bg-[#FAF8F3] p-6 text-center text-xs text-[#475569]">
                No payout accounts added yet. Add a bank account on the right to
                route Paystack collections directly to your chosen account.
              </div>
            ) : (
              <div className="space-y-3">
                {payoutAccounts.map((acc) => (
                  <div
                    key={acc.id}
                    className="rounded-xl border border-[#DCE3EC] bg-[#FAF8F3] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-[#0F172A]">
                          {acc.label}
                        </p>
                        {acc.isDefault && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                            <Check className="h-3 w-3" aria-hidden="true" />
                            Default
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#475569]">
                        {acc.bankName} ·{" "}
                        <span className="font-mono font-semibold text-[#0F172A]">
                          {acc.accountNumber}
                        </span>
                        {acc.accountName ? ` · ${acc.accountName}` : ""}
                      </p>
                      <p className="text-[11px] font-mono text-[#2DB5E8]">
                        Paystack Subaccount: {acc.subaccountCode}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 self-start sm:self-center">
                      {!acc.isDefault && (
                        <button
                          type="button"
                          onClick={() => handleSetDefaultPayout(acc.id)}
                          className="rounded-full border border-[#DCE3EC] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#2DB5E8] hover:border-[#2DB5E8] transition-colors"
                        >
                          Set Default
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeletePayout(acc.id)}
                        aria-label={`Remove ${acc.label}`}
                        className="rounded-full border border-[#DCE3EC] bg-[#FFFFFF] p-1.5 text-red-700 hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right: Add Payout Account Form */}
          <div className="lg:col-span-5 rounded-2xl border border-[#DCE3EC] bg-[#FFFFFF] p-6 space-y-4">
            <div className="flex items-center gap-2.5 border-b border-[#DCE3EC] pb-3.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#DCE3EC] bg-[#FAF8F3] text-[#2DB5E8]">
                <Plus className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-base font-semibold text-[#0F172A]">
                  Add Payout Bank Account
                </h2>
                <p className="text-xs text-[#475569]">
                  {paystackReady
                    ? "Registers a Paystack Subaccount automatically"
                    : "Enter an existing Paystack Subaccount Code"}
                </p>
              </div>
            </div>

            <form onSubmit={handleAddPayoutAccount} className="space-y-3.5">
              <div className="space-y-1">
                <label
                  htmlFor="payout-label"
                  className="block text-xs font-semibold text-[#475569]"
                >
                  Account Label
                </label>
                <input
                  id="payout-label"
                  type="text"
                  required
                  placeholder="e.g., Generalate Building Account"
                  value={payoutLabel}
                  onChange={(e) => setPayoutLabel(e.target.value)}
                  className="w-full rounded-xl border border-[#DCE3EC] bg-[#FAF8F3] px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#2DB5E8] focus:bg-[#FFFFFF] focus:outline-none"
                />
              </div>

              {banks.length > 0 ? (
                <div className="space-y-1">
                  <label
                    htmlFor="payout-bank"
                    className="block text-xs font-semibold text-[#475569]"
                  >
                    Settlement Bank
                  </label>
                  <select
                    id="payout-bank"
                    required
                    value={payoutBankCode}
                    onChange={(e) => setPayoutBankCode(e.target.value)}
                    className="w-full rounded-xl border border-[#DCE3EC] bg-[#FAF8F3] px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#2DB5E8] focus:bg-[#FFFFFF] focus:outline-none"
                  >
                    <option value="">Select Nigerian bank...</option>
                    {banks.map((b) => (
                      <option key={`${b.code}-${b.name}`} value={b.code}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="space-y-1">
                  <label
                    htmlFor="payout-bank-name"
                    className="block text-xs font-semibold text-[#475569]"
                  >
                    Bank Name
                  </label>
                  <input
                    id="payout-bank-name"
                    type="text"
                    required
                    placeholder="e.g., First Bank of Nigeria"
                    value={payoutBankName}
                    onChange={(e) => setPayoutBankName(e.target.value)}
                    className="w-full rounded-xl border border-[#DCE3EC] bg-[#FAF8F3] px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#2DB5E8] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                </div>
              )}

              <div className="space-y-1">
                <label
                  htmlFor="payout-acct-num"
                  className="block text-xs font-semibold text-[#475569]"
                >
                  Account Number (10-digit NUBAN)
                </label>
                <div className="flex gap-2">
                  <input
                    id="payout-acct-num"
                    type="text"
                    required
                    maxLength={10}
                    inputMode="numeric"
                    placeholder="2043816594"
                    value={payoutAccountNumber}
                    onChange={(e) =>
                      setPayoutAccountNumber(e.target.value.replace(/\D/g, ""))
                    }
                    className="flex-1 rounded-xl border border-[#DCE3EC] bg-[#FAF8F3] px-3.5 py-2 text-sm font-mono text-[#0F172A] focus:border-[#2DB5E8] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                  {banks.length > 0 && (
                    <button
                      type="button"
                      onClick={handleResolveAccount}
                      disabled={resolvingAccount}
                      className="shrink-0 rounded-xl border border-[#DCE3EC] bg-[#FAF8F3] px-3 py-2 text-xs font-semibold text-[#2DB5E8] hover:border-[#2DB5E8] disabled:opacity-50"
                    >
                      {resolvingAccount ? "Checking..." : "Verify Name"}
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="payout-acct-name"
                  className="block text-xs font-semibold text-[#475569]"
                >
                  Account Holder Name
                </label>
                <input
                  id="payout-acct-name"
                  type="text"
                  placeholder="Auto-filled on verify or enter manually"
                  value={payoutAccountName}
                  onChange={(e) => setPayoutAccountName(e.target.value)}
                  className="w-full rounded-xl border border-[#DCE3EC] bg-[#FAF8F3] px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#2DB5E8] focus:bg-[#FFFFFF] focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="payout-subaccount"
                  className="block text-xs font-semibold text-[#475569]"
                >
                  Paystack Subaccount Code{" "}
                  <span className="font-normal text-[#64748B]">
                    (optional — auto-created if blank)
                  </span>
                </label>
                <input
                  id="payout-subaccount"
                  type="text"
                  placeholder="ACCT_xxxxxxxxxx"
                  value={payoutSubaccountCode}
                  onChange={(e) => setPayoutSubaccountCode(e.target.value)}
                  className="w-full rounded-xl border border-[#DCE3EC] bg-[#FAF8F3] px-3.5 py-2 text-sm font-mono text-[#0F172A] focus:border-[#2DB5E8] focus:bg-[#FFFFFF] focus:outline-none"
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-medium text-[#0F172A]">
                <input
                  type="checkbox"
                  checked={payoutIsDefault}
                  onChange={(e) => setPayoutIsDefault(e.target.checked)}
                  className="h-4 w-4 accent-[#2DB5E8]"
                />
                <span>Set as default payout account for all donations</span>
              </label>

              {payoutError && (
                <p
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
                >
                  {payoutError}
                </p>
              )}

              <button
                type="submit"
                disabled={savingPayout}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#2DB5E8] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1B9ED0] disabled:opacity-60 transition-colors"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>
                  {savingPayout ? "Saving Account..." : "Save Payout Account"}
                </span>
              </button>
            </form>
          </div>
        </div>
      )}

      {activeTab === "portal" && (
        <form onSubmit={handleSavePortal} className="space-y-4 max-w-4xl">
          {/* Official Contact Info */}
          <div className="rounded-2xl border border-[#DCE3EC] bg-[#FFFFFF] p-6 space-y-4">
            <h2 className="text-base sm:text-lg font-semibold text-[#0F172A]">
              Official Contact Information
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2 space-y-1">
                <label
                  htmlFor="set-address"
                  className="block text-xs font-semibold text-[#475569]"
                >
                  Development Office Address
                </label>
                <input
                  id="set-address"
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full rounded-xl border border-[#DCE3EC] bg-[#FAF8F3] px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#2DB5E8] focus:bg-[#FFFFFF] focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="set-phones"
                  className="block text-xs font-semibold text-[#475569]"
                >
                  Telephone Numbers
                </label>
                <input
                  id="set-phones"
                  type="text"
                  value={phones}
                  onChange={(e) => setPhones(e.target.value)}
                  className="w-full rounded-xl border border-[#DCE3EC] bg-[#FAF8F3] px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#2DB5E8] focus:bg-[#FFFFFF] focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="set-email"
                  className="block text-xs font-semibold text-[#475569]"
                >
                  Official Email
                </label>
                <input
                  id="set-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-[#DCE3EC] bg-[#FAF8F3] px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#2DB5E8] focus:bg-[#FFFFFF] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Bank Account Display Settings */}
          <div className="rounded-2xl border border-[#DCE3EC] bg-[#FFFFFF] p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Landmark
                className="h-4 w-4 text-[#2DB5E8]"
                aria-hidden="true"
              />
              <h2 className="text-base sm:text-lg font-semibold text-[#0F172A]">
                Bank Account Public Display
              </h2>
            </div>
            <div className="py-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[#0F172A]">
                  FIRST BANK PLC — 2043816594
                </p>
                <p className="text-xs text-[#475569]">
                  Daughters of Divine Love Development Ministry (NGN)
                </p>
              </div>
              <button
                type="button"
                aria-pressed={showLocalBank}
                onClick={() => setShowLocalBank((prev) => !prev)}
                className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors self-start sm:self-center ${
                  showLocalBank
                    ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                    : "bg-amber-50 text-amber-800 border-amber-200"
                }`}
              >
                {showLocalBank
                  ? "Visible on Public Page"
                  : "Hidden on Public Page"}
              </button>
            </div>
          </div>

          {/* Leadership & Administration Record */}
          <div className="rounded-2xl border border-[#DCE3EC] bg-[#FFFFFF] p-6 space-y-4">
            <h2 className="text-base sm:text-lg font-semibold text-[#0F172A]">
              Leadership &amp; Administration Record
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label
                  htmlFor="set-sg"
                  className="block text-xs font-semibold text-[#475569]"
                >
                  Superior General
                </label>
                <input
                  id="set-sg"
                  type="text"
                  value={superiorGeneral}
                  onChange={(e) => setSuperiorGeneral(e.target.value)}
                  className="w-full rounded-xl border border-[#DCE3EC] bg-[#FAF8F3] px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#2DB5E8] focus:bg-[#FFFFFF] focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="set-staff"
                  className="block text-xs font-semibold text-[#475569]"
                >
                  Development Office Staff
                </label>
                <input
                  id="set-staff"
                  type="text"
                  value={devOfficeStaff}
                  onChange={(e) => setDevOfficeStaff(e.target.value)}
                  className="w-full rounded-xl border border-[#DCE3EC] bg-[#FAF8F3] px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#2DB5E8] focus:bg-[#FFFFFF] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={savingPortal}
            className="inline-flex items-center gap-2 rounded-full bg-[#2DB5E8] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1B9ED0] disabled:opacity-60 transition-colors"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            <span>
              {savingPortal ? "Saving..." : "Save Portal Settings"}
            </span>
          </button>
        </form>
      )}

      {/* Delete Account Confirmation Modal (Flat 1px border, NO shadow) */}
      {activeTab === "audit" && (
        <div className="rounded-2xl border border-[#DCE3EC] bg-[#FFFFFF] overflow-hidden">
          <div className="border-b border-[#DCE3EC] px-6 py-4 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A]">
                Admin Activity Audit Log
              </h2>
              <p className="text-xs text-[#475569]">
                Tracks which administrator created, updated, or deleted projects,
                donations, accounts, or portal settings.
              </p>
            </div>
            <span className="text-xs font-semibold text-[#475569] tabular-nums">
              {auditLogs.length} recent events
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-[#DCE3EC] bg-[#FAF8F3] text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
                <tr>
                  <th className="px-5 py-3">When</th>
                  <th className="px-5 py-3">Admin</th>
                  <th className="px-5 py-3">Action</th>
                  <th className="px-5 py-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE3EC]">
                {loadingAudit ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-5 py-8 text-center text-xs text-[#475569]"
                    >
                      Loading audit log...
                    </td>
                  </tr>
                ) : auditLogs.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-5 py-8 text-center text-xs text-[#475569]"
                    >
                      No admin activity recorded yet.
                    </td>
                  </tr>
                ) : (
                  auditLogs.map((entry) => (
                    <tr key={entry.id} className="hover:bg-[#FAF8F3]/60">
                      <td className="px-5 py-3 whitespace-nowrap text-xs text-[#475569] tabular-nums">
                        {new Date(entry.createdAt).toLocaleString()}
                      </td>
                      <td className="px-5 py-3">
                        <p className="font-semibold text-[#0F172A]">
                          {entry.actorName}
                        </p>
                        <p className="text-[11px] text-[#64748B]">
                          {entry.actorEmail}
                        </p>
                      </td>
                      <td className="px-5 py-3 whitespace-nowrap">
                        <span className="inline-flex rounded-full border border-[#DCE3EC] bg-[#FAF8F3] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#0F172A]">
                          {entry.action}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-[#334155]">
                        {entry.summary}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {accountToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[#0F172A]/35"
            onClick={() => !deletingAccount && setAccountToDelete(null)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-account-modal-title"
            className="relative z-50 w-full max-w-sm rounded-2xl border border-[#DCE3EC] bg-[#FFFFFF] p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="delete-account-modal-title"
                  className="font-serif text-xl font-semibold text-[#0F172A]"
                >
                  Delete this account?
                </h2>
                <p className="mt-1.5 text-sm text-[#475569]">
                  <strong>{accountToDelete.name}</strong> (
                  {accountToDelete.email}) will immediately lose access to the
                  Admin Portal.
                </p>
              </div>
              <button
                type="button"
                disabled={deletingAccount}
                onClick={() => setAccountToDelete(null)}
                aria-label="Close confirmation modal"
                className="rounded-full border border-[#DCE3EC] p-1.5 text-[#475569] hover:text-[#0F172A]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-[#DCE3EC]">
              <button
                type="button"
                disabled={deletingAccount}
                onClick={() => setAccountToDelete(null)}
                className="rounded-full border border-[#DCE3EC] bg-[#FFFFFF] px-4 py-2 text-xs sm:text-sm font-semibold text-[#0F172A] hover:border-[#2DB5E8]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingAccount}
                onClick={handleConfirmDeleteAccount}
                className="inline-flex items-center gap-1.5 rounded-full border border-red-700 bg-red-700 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-60"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {deletingAccount ? "Deleting..." : "Delete Account"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
