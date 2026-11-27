export interface ImpactMetric {
  value: string;
  label: string;
  detail: string;
}

export interface TimelineMilestone {
  date: string;
  title: string;
  description: string;
}

export type ProjectCategory =
  | "All"
  | "General"
  | "Education & Formation"
  | "Healthcare Services"
  | "Mental Health"
  | "Empowerment & Social Projects"
  | "Construction (Mother House & Generalate)"
  | (string & {});

export interface ProjectItem {
  id: string;
  category: Exclude<ProjectCategory, "All">;
  title: string;
  location: string;
  description: string;
  targetDisplay: string;
  raisedDisplay: string;
  progressPercent: number;
  imageUrl?: string;
  imageAlt?: string;
}

export interface RegionItem {
  name: string;
  headquarters: string;
  countryGroup: string;
  addressPlaceholder: string;
  contactPlaceholder: string;
}

export interface BankAccount {
  id: string;
  badge: string;
  bankName: string;
  accountName: string;
  accountNumber: string;
  swiftCode?: string;
  purpose: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export const IMPACT_METRICS: ImpactMetric[] = [
  {
    value: "1969",
    label: "Year Founded",
    detail: "Founded during the Nigeria-Biafra war at Ukpor, Anambra State",
  },
  {
    value: "1,000+",
    label: "Professed Daughters",
    detail: "Professed Daughters serving across the globe",
  },
  {
    value: "12 Regions",
    label: "Global Presence",
    detail: "Spanning Nigeria, Africa, Europe, the Americas & the Caribbean",
  },
  {
    value: "6 Core Ministries",
    label: "Apostolic Services",
    detail: "Education, Healthcare, Mental Health, Empowerment & Social Services",
  },
];

export const CONGREGATIONAL_STATEMENTS = {
  eyebrow: "Congregational Identity",
  heading: "Daughters of Divine Love Congregation",
  items: [
    {
      label: "DDL Charism",
      text: "“Generous loving response to Divine Love Incarnate.”",
    },
    {
      label: "DDL Vision",
      text: "“We, the Daughters of Divine Love, are called to embody God’s love and manifest it to humanity and the rest of creation.”",
    },
    {
      label: "DDL Mission",
      text: "“We, the Daughters of Divine Love, an international Congregation of Women Religious, impelled by the Gospel of Christ and the spirit of our Founder are called to a courageous loving response to Divine Love incarnate in contemplation, harmonious community living and apostolic action made visible in selfless liberating services to the entire creation.”",
    },
  ],
};

export const DEVELOPMENT_OFFICE_STATEMENTS = {
  eyebrow: "Development Office, Nigeria",
  heading: "DDL Development Office, Nigeria",
  items: [
    {
      label: "Development Office Nigeria Vision",
      text: "“We envision a world where everyone attains the basic standards of – Health, Academics, Spiritual and Socio-economic empowerment.”",
    },
    {
      label: "Development Office Nigeria Mission",
      text: "“We inspire hope aimed at advancing and transforming people’s lives through compassionate giving, empowerment, and other charitable works.”",
    },
  ],
};

export const HERITAGE_TIMELINE: TimelineMilestone[] = [
  {
    date: "July 16, 1969",
    title: "Foundation in Refugee Conditions",
    description:
      "Founded in refugee conditions at Ukpor, Anambra State by Most Rev. Godfrey Mary Paul Okoye, C.S.Sp., in response to the urgent humanitarian and spiritual needs of the Nigeria-Biafra war.",
  },
  {
    date: "Nov 4, 1973",
    title: "First Religious Profession",
    description:
      "First Religious Profession of 16 foundation members, formed and nurtured under Mother Mary Charles Anyanwu.",
  },
  {
    date: "March 17, 1977",
    title: "Perseverance & Stewardship",
    description:
      "Passing of Founder Bishop Okoye; the Congregation perseveres under Mother Maria Ifechukwu Udorah, Bishop Michael Eneja, and the Association of Friends of the Daughters (led by Dr. Mrs. Winifred Kaine).",
  },
  {
    date: "2000 & 2005",
    title: "Development Office Established",
    description:
      "DDL Development Office established by Sr. Mary Paul Asoegwu (2000) and formally extended to Nigeria (2005) to coordinate sustainable apostolic and charitable projects.",
  },
  {
    date: "Present Day",
    title: "Global Leadership & Nigeria Office",
    description:
      "Led globally by Superior General Rev. Mother Mary Anastasia Dike, with the Nigeria Development Office staffed by Sr. Mary Diana Eneduanya (since 2021).",
  },
];

export const PROJECT_CATEGORIES: ProjectCategory[] = [
  "All",
  "General",
  "Education & Formation",
  "Healthcare Services",
  "Mental Health",
  "Empowerment & Social Projects",
  "Construction (Mother House & Generalate)",
];

export const PROJECTS: ProjectItem[] = [
  {
    id: "retirement-home-generalate",
    category: "Construction (Mother House & Generalate)",
    title: "Retirement Home (Generalate) for Elderly & Infirm Sisters",
    location: "Trans Ekulu, Enugu, Nigeria",
    description:
      "Completing a dignified sanctuary and specialized care residence for elderly and infirm Daughters of Divine Love who have dedicated their lives to selfless service.",
    targetDisplay: "Target TBD",
    raisedDisplay: "₦0.00",
    progressPercent: 18,
    imageUrl: "/images/ddl-generalate-construction.jpg",
    imageAlt:
      "Active roof truss and structural construction of the DDL Generalate Retirement Home in Enugu, Nigeria",
  },
  {
    id: "mother-house-chapel",
    category: "Construction (Mother House & Generalate)",
    title: "Mother House & Generalate Infrastructure Renewal",
    location: "Enugu State, Nigeria",
    description:
      "Essential structural maintenance, solar power resilience, and water systems supporting the central administrative and spiritual hub of the Congregation.",
    targetDisplay: "Target TBD",
    raisedDisplay: "₦0.00",
    progressPercent: 12,
    imageUrl: "/images/ddl-market-ministry.jpg",
    imageAlt:
      "Daughter of Divine Love Sister walking with local community members in Nigeria",
  },
  {
    id: "rural-scholarship-fund",
    category: "Education & Formation",
    title: "Catholic Schools & Girls’ Scholarship Endowment",
    location: "Enugu, Nsukka & Abuja Regions",
    description:
      "Providing tuition grants, textbooks, nutrition, and learning support for indigent students and young children in DDL-administered schools and homes.",
    targetDisplay: "Target TBD",
    raisedDisplay: "₦0.00",
    progressPercent: 24,
    imageUrl: "/images/ddl-hero-children.jpg",
    imageAlt:
      "Daughters of Divine Love Sisters serving warm meals to young children",
  },
  {
    id: "novitiate-formation",
    category: "Education & Formation",
    title: "Initial & Ongoing Religious Formation Support",
    location: "Nigeria & Kenya Formation Houses",
    description:
      "Supporting academic, theological, and pastoral formation for postulants and novices preparing for lifelong missionary service.",
    targetDisplay: "Target TBD",
    raisedDisplay: "₦0.00",
    progressPercent: 15,
    imageUrl: "/images/ddl-hero-community.jpg",
    imageAlt:
      "Smiling women in rural Nigeria holding clean water filtration buckets distributed during DDL outreach",
  },
  {
    id: "maternal-child-clinic",
    category: "Healthcare Services",
    title: "Rural Maternal & Primary Healthcare Clinics",
    location: "Anambra, Enugu & Imo States",
    description:
      "Equipping community clinics with essential maternal care supplies, diagnostic tools, and subsidized medicines for underserved rural families.",
    targetDisplay: "Target TBD",
    raisedDisplay: "₦0.00",
    progressPercent: 30,
    imageUrl: "/images/ddl-healthcare.jpg",
    imageAlt:
      "Daughters of Divine Love Sisters providing medical and nursing care in a hospital ward",
  },
  {
    id: "mental-health-rehab",
    category: "Mental Health",
    title: "Compassionate Mental Health & Rehabilitation Outreach",
    location: "South-East Nigeria",
    description:
      "Holistic psychiatric care, pastoral visitation, counseling, and community reintegration restoring dignity to persons in distress.",
    targetDisplay: "Target TBD",
    raisedDisplay: "₦0.00",
    progressPercent: 20,
    imageUrl: "/images/ddl-hospital-visit.jpg",
    imageAlt:
      "Daughters of Divine Love Sisters visiting and comforting a patient in a hospital ward",
  },
  {
    id: "widows-youth-empowerment",
    category: "Empowerment & Social Projects",
    title: "Women, Widows & Youth Vocational Empowerment",
    location: "Abakpa & Rural Parishes",
    description:
      "Skills acquisition, micro-grants, cooking equipment, and vocational startup kits fostering economic self-reliance for vulnerable households and survivors.",
    targetDisplay: "Target TBD",
    raisedDisplay: "₦0.00",
    progressPercent: 22,
    imageUrl: "/images/ddl-empowerment.jpg",
    imageAlt:
      "Daughter of Divine Love Sister presenting vocational empowerment equipment and certificate",
  },
  {
    id: "general-apostolic-fund",
    category: "General",
    title: "Clean Water & General Apostolic Relief Fund",
    location: "All 12 Regions Worldwide",
    description:
      "Flexible resources enabling the Development Office to deliver clean water filters, emergency relief, and urgent humanitarian aid.",
    targetDisplay: "Target TBD",
    raisedDisplay: "₦0.00",
    progressPercent: 10,
    imageUrl: "/images/ddl-water-outreach.jpg",
    imageAlt:
      "Daughter of Divine Love Sister demonstrating clean filtered water to community women",
  },
];

export const REGIONS: RegionItem[] = [
  {
    name: "Enugu Region",
    headquarters: "Enugu State, Nigeria",
    countryGroup: "Nigeria",
    addressPlaceholder: "Regional Secretariat, Enugu, Enugu State",
    contactPlaceholder: "ddldevoff@gmail.com • +234 803 771 7508",
  },
  {
    name: "Onitsha Region",
    headquarters: "Anambra State, Nigeria",
    countryGroup: "Nigeria",
    addressPlaceholder: "Regional House, Onitsha Archdiocese",
    contactPlaceholder: "Inquiries via DDL Development Office (ddldevoff@gmail.com)",
  },
  {
    name: "Issele-Uku Region",
    headquarters: "Delta State, Nigeria",
    countryGroup: "Nigeria",
    addressPlaceholder: "Regional House, Issele-Uku Diocese",
    contactPlaceholder: "Inquiries via DDL Development Office (ddldevoff@gmail.com)",
  },
  {
    name: "Nsukka Region",
    headquarters: "Enugu State, Nigeria",
    countryGroup: "Nigeria",
    addressPlaceholder: "Regional House, Nsukka Diocese",
    contactPlaceholder: "Inquiries via DDL Development Office (ddldevoff@gmail.com)",
  },
  {
    name: "Abuja Region",
    headquarters: "FCT Abuja, Nigeria",
    countryGroup: "Nigeria",
    addressPlaceholder: "Regional House, Abuja Archdiocese",
    contactPlaceholder: "Inquiries via DDL Development Office (ddldevoff@gmail.com)",
  },
  {
    name: "Owerri Region",
    headquarters: "Imo State, Nigeria",
    countryGroup: "Nigeria",
    addressPlaceholder: "Regional House, Owerri Archdiocese",
    contactPlaceholder: "Inquiries via DDL Development Office (ddldevoff@gmail.com)",
  },
  {
    name: "English Region",
    headquarters: "United Kingdom",
    countryGroup: "Europe",
    addressPlaceholder: "Regional House, England",
    contactPlaceholder: "Inquiries via DDL Development Office (ddldevoff@gmail.com)",
  },
  {
    name: "German Region",
    headquarters: "Germany & Switzerland",
    countryGroup: "Europe",
    addressPlaceholder: "Regional House, Germany",
    contactPlaceholder: "Inquiries via DDL Development Office (ddldevoff@gmail.com)",
  },
  {
    name: "Italian Region",
    headquarters: "Italy & France",
    countryGroup: "Europe",
    addressPlaceholder: "Regional House, Italy",
    contactPlaceholder: "Inquiries via DDL Development Office (ddldevoff@gmail.com)",
  },
  {
    name: "American Region",
    headquarters: "USA & Caribbean Missions",
    countryGroup: "Americas & Caribbean",
    addressPlaceholder: "Regional House, United States",
    contactPlaceholder: "Inquiries via DDL Development Office (ddldevoff@gmail.com)",
  },
  {
    name: "Kenya Region",
    headquarters: "Kenya",
    countryGroup: "East Africa",
    addressPlaceholder: "Regional House, Kenya",
    contactPlaceholder: "Inquiries via DDL Development Office (ddldevoff@gmail.com)",
  },
  {
    name: "Gabon Region",
    headquarters: "Gabon, Cameroon, T'Chad & Mali",
    countryGroup: "Central & West Africa",
    addressPlaceholder: "Regional House, Gabon",
    contactPlaceholder: "Inquiries via DDL Development Office (ddldevoff@gmail.com)",
  },
];

export const MISSION_COUNTRIES: string[] = [
  "Nigeria",
  "Gabon",
  "Cameroon",
  "T'Chad",
  "Mali",
  "Kenya",
  "England",
  "Germany",
  "Switzerland",
  "Italy",
  "France",
  "USA",
  "Cuba",
  "Jamaica",
  "Haiti",
];

export const BANK_ACCOUNTS: BankAccount[] = [
  {
    id: "dev-ministry",
    badge: "Local / Development Ministry",
    bankName: "FIRST BANK PLC",
    accountName: "Daughters of Divine Love Development Ministry",
    accountNumber: "2043816594",
    purpose:
      "For Nigerian local transfers, project sponsorships, education, healthcare, and empowerment initiatives.",
  },
  {
    id: "congregation-wire",
    badge: "Congregation / International Wire",
    bankName: "First Bank of Nigeria",
    accountName: "Daughters of Divine Love Congregation",
    accountNumber: "2033610245",
    swiftCode: "FBNINGLA",
    purpose:
      "For Congregational support, Generalate / Retirement Home contributions, and international SWIFT wire transfers.",
  },
];

export const DONOR_FAQS: FaqItem[] = [
  {
    id: "faq-allocation",
    question: "How are donated funds allocated and accounted for?",
    answer:
      "Every contribution received by the Daughters of Divine Love Development Office, Nigeria is recorded against the specific project or ministry you designate. Funds designated for the Retirement Home (Generalate), Education, Healthcare, Mental Health, or Empowerment are ring-fenced for those respective apostolic works.",
  },
  {
    id: "faq-receipts",
    question: "Will I receive an official acknowledgment or receipt?",
    answer:
      "Yes. Online donations generate an immediate reference confirmation, and donors who make direct bank transfers or international wires may email their transfer slip to ddldevoff@gmail.com to receive an official acknowledgment letter from the Development Office.",
  },
  {
    id: "faq-visits",
    question: "Can benefactors visit DDL project sites or the Generalate?",
    answer:
      "Yes. Friends, benefactors, and partner organizations are warmly welcome to visit our schools, clinics, empowerment centers, or the Generalate in Trans Ekulu, Enugu. Please contact the Development Office in advance via phone (08037717508 or 08104629455) or email to schedule a visit.",
  },
  {
    id: "faq-international",
    question: "How can international donors contribute from outside Nigeria?",
    answer:
      "International benefactors can contribute securely in Naira (₦) via Paystack card checkout in our online giving form, or reach out directly to the Development Office at ddldevoff@gmail.com for institutional partnership arrangements.",
  },
];
