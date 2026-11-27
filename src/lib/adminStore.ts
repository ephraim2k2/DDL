import {
  PROJECTS,
  REGIONS,
  type ProjectItem,
  type RegionItem,
} from "@/data/ddlData";

export interface DonationRecord {
  id: string;
  refId: string;
  donorName: string;
  donorEmail: string;
  amount: string;
  currency: "NGN" | "USD";
  frequency: "One-Time Gift" | "Monthly Gift";
  projectTitle: string;
  dedication?: string;
  status: "Pending" | "Confirmed" | "Receipt Sent";
  createdAt: string;
}

export interface ContactInquiry {
  id: string;
  name: string;
  email: string;
  phone?: string;
  topic: string;
  message: string;
  status: "Unread" | "Replied";
  createdAt: string;
}

export interface AppealSettings {
  eyebrow: string;
  title: string;
  description: string;
  locationNote: string;
}

export const DEFAULT_APPEAL: AppealSettings = {
  eyebrow: "Epoch-Making Appeal",
  title: "Retirement Home (Generalate) for Elderly & Infirm Sisters",
  description:
    "“The Congregation is seeking funds to complete the Retirement Home (Generalate) for our elderly and infirm Sisters who have spent their lives in selfless service. Be part of this epoch-making history through your support.”",
  locationNote:
    "Generalate, Trans Ekulu, Enugu, Nigeria • Residential & medical care for senior Sisters",
};

const EMPTY_DONATIONS: DonationRecord[] = [];
const EMPTY_INQUIRIES: ContactInquiry[] = [];

const KEYS = {
  projects: "ddl_admin_projects_v1",
  regions: "ddl_admin_regions_v1",
  appeal: "ddl_admin_appeal_v1",
  donations: "ddl_admin_donations_v1",
  inquiries: "ddl_admin_inquiries_v1",
};

// Cache parsed snapshots by raw string so useSyncExternalStore gets stable object references
const snapshotCache = new Map<string, { raw: string | null; value: unknown }>();

function readSnapshot<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    const cached = snapshotCache.get(key);
    if (cached && cached.raw === raw) {
      return cached.value as T;
    }
    const parsed = raw ? (JSON.parse(raw) as T) : fallback;
    snapshotCache.set(key, { raw, value: parsed });
    return parsed;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    const raw = JSON.stringify(value);
    window.localStorage.setItem(key, raw);
    snapshotCache.set(key, { raw, value });
    window.dispatchEvent(new Event("ddl-store-update"));
  } catch {
    // Ignore storage quota errors
  }
}

export function subscribePortalStore(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", callback);
  window.addEventListener("ddl-store-update", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("ddl-store-update", callback);
  };
}

export function getStoredProjects(): ProjectItem[] {
  return readSnapshot<ProjectItem[]>(KEYS.projects, PROJECTS);
}
export function getServerProjects(): ProjectItem[] {
  return PROJECTS;
}
export function saveStoredProjects(projects: ProjectItem[]): void {
  writeStorage(KEYS.projects, projects);
}

export function getStoredRegions(): RegionItem[] {
  return readSnapshot<RegionItem[]>(KEYS.regions, REGIONS);
}
export function getServerRegions(): RegionItem[] {
  return REGIONS;
}
export function saveStoredRegions(regions: RegionItem[]): void {
  writeStorage(KEYS.regions, regions);
}

export function getStoredAppeal(): AppealSettings {
  return readSnapshot<AppealSettings>(KEYS.appeal, DEFAULT_APPEAL);
}
export function getServerAppeal(): AppealSettings {
  return DEFAULT_APPEAL;
}
export function saveStoredAppeal(appeal: AppealSettings): void {
  writeStorage(KEYS.appeal, appeal);
}

export function getStoredDonations(): DonationRecord[] {
  return readSnapshot<DonationRecord[]>(KEYS.donations, EMPTY_DONATIONS);
}
export function getServerDonations(): DonationRecord[] {
  return EMPTY_DONATIONS;
}
export function addDonationRecord(record: DonationRecord): void {
  const existing = getStoredDonations();
  writeStorage(KEYS.donations, [record, ...existing]);
}
export function saveStoredDonations(records: DonationRecord[]): void {
  writeStorage(KEYS.donations, records);
}

export function getStoredInquiries(): ContactInquiry[] {
  return readSnapshot<ContactInquiry[]>(KEYS.inquiries, EMPTY_INQUIRIES);
}
export function getServerInquiries(): ContactInquiry[] {
  return EMPTY_INQUIRIES;
}
export function addContactInquiry(inquiry: ContactInquiry): void {
  const existing = getStoredInquiries();
  writeStorage(KEYS.inquiries, [inquiry, ...existing]);
}
export function saveStoredInquiries(inquiries: ContactInquiry[]): void {
  writeStorage(KEYS.inquiries, inquiries);
}

export function resetAllPortalData(): void {
  if (typeof window === "undefined") return;
  Object.values(KEYS).forEach((k) => {
    window.localStorage.removeItem(k);
    snapshotCache.delete(k);
  });
  window.dispatchEvent(new Event("ddl-store-update"));
}
