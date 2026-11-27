import type { ProjectCategory } from "@/data/ddlData";

export type AdminViewId =
  | "overview"
  | "projects"
  | "donations"
  | "content"
  | "settings";

export interface PayoutAccount {
  id: string;
  label: string;
  bankName: string;
  bankCode: string;
  accountNumber: string;
  accountName: string;
  subaccountCode: string;
  isDefault: boolean;
  createdAt: string;
}

export interface AdminProject {
  id: string;
  title: string;
  category: Exclude<ProjectCategory, "All">;
  summary: string;
  description: string;
  targetNgn: number;
  raisedNgn: number;
  status: "Published" | "Draft";
  featured: boolean;
  completed?: boolean;
  thumbnail: string;
  payoutAccountId?: string;
}

export interface AdminDonation {
  id: string;
  date: string;
  donorName: string;
  donorEmail: string;
  donorPhone?: string;
  projectTitle: string;
  channel:
    | "Paystack Card"
    | "Paystack Transfer"
    | "Paystack USSD"
    | "First Bank Transfer - 2043816594"
    | "Intl Wire - FBNINGLA"
    | "First Bank Congregation - 2033610245";
  currency: "NGN" | "USD";
  amount: number;
  status: "Verified" | "Pending Verification";
  receiptSent: boolean;
  payoutAccountId?: string;
  payoutAccountLabel?: string;
}

export interface AdminRegion {
  name: string;
  headquarters: string;
  communityCount: number;
  address: string;
  provincialContact: string;
  phone: string;
}

export interface NewsItem {
  id: string;
  date: string;
  title: string;
  summary: string;
  status: "Published" | "Draft";
}

export interface AdminFaq {
  id: string;
  question: string;
  answer: string;
}

export const INITIAL_ADMIN_PROJECTS: AdminProject[] = [
  {
    id: "adm-proj-1",
    title: "Retirement Home (Generalate) for Elderly & Infirm Sisters",
    category: "Construction (Mother House & Generalate)",
    summary:
      "Completing residential suites and nursing wing at Trans Ekulu, Enugu.",
    description:
      "The Congregation is seeking funds to complete the Retirement Home (Generalate) for our elderly and infirm Sisters who have spent their lives in selfless service.",
    targetNgn: 45000000,
    raisedNgn: 28800000,
    status: "Published",
    featured: true,
    thumbnail: "/images/ddl-generalate-construction.jpg",
  },
  {
    id: "adm-proj-2",
    title: "Rural Maternal & Primary Healthcare Clinics",
    category: "Healthcare Services",
    summary: "Maternal kits, diagnostics, and subsidized rural clinic care.",
    description:
      "Equipping community clinics across Anambra, Enugu, and Imo States with essential maternal care supplies and diagnostic instruments.",
    targetNgn: 18500000,
    raisedNgn: 11200000,
    status: "Published",
    featured: true,
    thumbnail: "/images/ddl-healthcare.jpg",
  },
  {
    id: "adm-proj-3",
    title: "Catholic Schools & Girls’ Scholarship Endowment",
    category: "Education & Formation",
    summary: "Tuition grants and learning materials for indigent students.",
    description:
      "Supporting primary and secondary education for vulnerable children and young women across Enugu, Nsukka, and Abuja Regions.",
    targetNgn: 12000000,
    raisedNgn: 6450000,
    status: "Published",
    featured: false,
    thumbnail: "/images/ddl-hero-children.jpg",
  },
  {
    id: "adm-proj-4",
    title: "Women, Widows & Youth Vocational Empowerment",
    category: "Empowerment & Social Projects",
    summary: "Vocational startup kits, tailoring, and agro-processing.",
    description:
      "Skills acquisition and micro-grants fostering economic self-reliance for widows, survivors, and youth in Abakpa and rural parishes.",
    targetNgn: 9500000,
    raisedNgn: 4100000,
    status: "Published",
    featured: false,
    thumbnail: "/images/ddl-empowerment.jpg",
  },
  {
    id: "adm-proj-5",
    title: "Compassionate Mental Health & Rehabilitation Outreach",
    category: "Mental Health",
    summary: "Psychiatric care, pastoral visitation, and reintegration.",
    description:
      "Holistic psychiatric care, counseling, and community reintegration restoring dignity to persons in distress across South-East Nigeria.",
    targetNgn: 8000000,
    raisedNgn: 2950000,
    status: "Draft",
    featured: false,
    thumbnail: "/images/ddl-hospital-visit.jpg",
  },
];

export const INITIAL_ADMIN_DONATIONS: AdminDonation[] = [
  {
    id: "DDL-TXN-8901",
    date: "18 Nov 2026",
    donorName: "Chief & Mrs. C. Okafor",
    donorEmail: "okafor.family@example.com",
    projectTitle: "Retirement Home (Generalate) for Elderly & Infirm Sisters",
    channel: "First Bank Transfer - 2043816594",
    currency: "NGN",
    amount: 2500000,
    status: "Pending Verification",
    receiptSent: false,
  },
  {
    id: "DDL-TXN-8900",
    date: "17 Nov 2026",
    donorName: "St. Theresa Parish Friends Assoc.",
    donorEmail: "stewardship@sttheresa.org",
    projectTitle: "Retirement Home (Generalate) for Elderly & Infirm Sisters",
    channel: "Intl Wire - FBNINGLA",
    currency: "USD",
    amount: 4500,
    status: "Verified",
    receiptSent: true,
  },
  {
    id: "DDL-TXN-8899",
    date: "16 Nov 2026",
    donorName: "Dr. Adaobi Nwachukwu",
    donorEmail: "adaobi.n@example.com",
    projectTitle: "Rural Maternal & Primary Healthcare Clinics",
    channel: "Paystack Card",
    currency: "NGN",
    amount: 150000,
    status: "Verified",
    receiptSent: true,
  },
  {
    id: "DDL-TXN-8898",
    date: "15 Nov 2026",
    donorName: "Engr. Emmanuel Eze",
    donorEmail: "e.eze@example.com",
    projectTitle: "Catholic Schools & Girls’ Scholarship Endowment",
    channel: "First Bank Transfer - 2043816594",
    currency: "NGN",
    amount: 500000,
    status: "Pending Verification",
    receiptSent: false,
  },
  {
    id: "DDL-TXN-8897",
    date: "12 Nov 2026",
    donorName: "Sr. M. Claire Benefactor Circle",
    donorEmail: "circle@example.org",
    projectTitle: "Women, Widows & Youth Vocational Empowerment",
    channel: "Intl Wire - FBNINGLA",
    currency: "USD",
    amount: 1850,
    status: "Verified",
    receiptSent: true,
  },
];

export const INITIAL_ADMIN_REGIONS: AdminRegion[] = [
  {
    name: "Enugu Region",
    headquarters: "Enugu State, Nigeria",
    communityCount: 28,
    address: "P.O. Box 546, Abakpa, Enugu, Enugu State",
    provincialContact: "Sr. Mary Diana Eneduanya",
    phone: "08037717508",
  },
  {
    name: "Onitsha Region",
    headquarters: "Anambra State, Nigeria",
    communityCount: 19,
    address: "Regional House, Onitsha Archdiocese",
    provincialContact: "Regional Secretariat",
    phone: "08104629455",
  },
  {
    name: "Issele-Uku Region",
    headquarters: "Delta State, Nigeria",
    communityCount: 12,
    address: "Regional House, Issele-Uku Diocese",
    provincialContact: "Regional Secretariat",
    phone: "Pending Update",
  },
  {
    name: "Nsukka Region",
    headquarters: "Enugu State, Nigeria",
    communityCount: 15,
    address: "Regional House, Nsukka Diocese",
    provincialContact: "Regional Secretariat",
    phone: "Pending Update",
  },
  {
    name: "Abuja Region",
    headquarters: "FCT Abuja, Nigeria",
    communityCount: 14,
    address: "Regional House, Abuja Archdiocese",
    provincialContact: "Regional Secretariat",
    phone: "Pending Update",
  },
  {
    name: "Owerri Region",
    headquarters: "Imo State, Nigeria",
    communityCount: 16,
    address: "Regional House, Owerri Archdiocese",
    provincialContact: "Regional Secretariat",
    phone: "Pending Update",
  },
  {
    name: "English Region",
    headquarters: "United Kingdom",
    communityCount: 8,
    address: "Regional House, England",
    provincialContact: "Regional Secretariat",
    phone: "Pending Update",
  },
  {
    name: "German Region",
    headquarters: "Germany & Switzerland",
    communityCount: 9,
    address: "Regional House, Germany",
    provincialContact: "Regional Secretariat",
    phone: "Pending Update",
  },
  {
    name: "Italian Region",
    headquarters: "Italy & France",
    communityCount: 7,
    address: "Regional House, Italy",
    provincialContact: "Regional Secretariat",
    phone: "Pending Update",
  },
  {
    name: "American Region",
    headquarters: "USA & Caribbean Missions",
    communityCount: 11,
    address: "Regional House, United States",
    provincialContact: "Regional Secretariat",
    phone: "Pending Update",
  },
  {
    name: "Kenya Region",
    headquarters: "Kenya",
    communityCount: 6,
    address: "Regional House, Kenya",
    provincialContact: "Regional Secretariat",
    phone: "Pending Update",
  },
  {
    name: "Gabon Region",
    headquarters: "Gabon, Cameroon, T'Chad & Mali",
    communityCount: 10,
    address: "Regional House, Gabon",
    provincialContact: "Regional Secretariat",
    phone: "Pending Update",
  },
];

export const INITIAL_NEWS_ITEMS: NewsItem[] = [
  {
    id: "news-1",
    date: "14 Nov 2026",
    title: "Generalate Retirement Home Roof Truss Installation Completed",
    summary:
      "Structural steel roofing trusses have been installed at the Trans Ekulu Generalate Retirement Home site in Enugu.",
    status: "Published",
  },
  {
    id: "news-2",
    date: "02 Nov 2026",
    title: "Vocational Empowerment Kits Distributed to 35 Women in Abakpa",
    summary:
      "Beneficiaries received gas cookers, sewing machines, and micro-business grants through the DDL Development Office.",
    status: "Published",
  },
];

export const INITIAL_ADMIN_FAQS: AdminFaq[] = [
  {
    id: "faq-1",
    question: "How are donated funds allocated and accounted for?",
    answer:
      "Every contribution received by the Daughters of Divine Love Development Office, Nigeria is recorded against the specific project or ministry you designate.",
  },
  {
    id: "faq-2",
    question: "Will I receive an official acknowledgment or receipt?",
    answer:
      "Yes. Online donations generate an immediate reference confirmation, and bank transfer donors receive official receipts from ddldevoff@gmail.com.",
  },
  {
    id: "faq-3",
    question: "Can benefactors visit DDL project sites or the Generalate?",
    answer:
      "Yes. Friends and benefactors are welcome to visit our schools, clinics, empowerment centers, or the Generalate in Trans Ekulu, Enugu.",
  },
];
