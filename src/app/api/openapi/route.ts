import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminAuth";

const OPENAPI_SPEC = {
  openapi: "3.0.3",
  info: {
    title: "Daughters of Divine Love (DDL) — Portal & Admin API",
    version: "1.0.0",
    description:
      "REST API powering the Daughters of Divine Love (DDL) Congregation & Development Office, Nigeria web portal and Admin Dashboard.",
    contact: {
      name: "DDL Development Office, Nigeria",
      email: "ddldevoff@gmail.com",
    },
  },
  servers: [
    {
      url: "http://localhost:3005",
      description: "Local Next.js Production Server",
    },
  ],
  tags: [
    { name: "Admin Auth", description: "HTTP-only cookie session management" },
    { name: "Projects", description: "Ministries & capital appeals CRUD" },
    { name: "Appeals", description: "Featured Urgent Appeal banner & goals" },
    { name: "Donations", description: "Online gifts & bank deposit ledger" },
    { name: "Contact", description: "Public contact inquiries" },
    {
      name: "Portal",
      description: "Appeal, 12 Regions, News, Prayers, FAQs & Settings",
    },
  ],
  paths: {
    "/api/admin/auth": {
      get: {
        tags: ["Admin Auth"],
        summary: "Check current admin session",
        responses: {
          "200": {
            description: "Session status",
            content: {
              "application/json": {
                example: { authenticated: true },
              },
            },
          },
        },
      },
      post: {
        tags: ["Admin Auth"],
        summary: "Sign in with admin passcode",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["email", "password"],
                properties: {
                  email: { type: "string", example: "ddldevoff@gmail.com" },
                  password: { type: "string", example: "DDL1969" },
                },
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Authenticated (sets httpOnly ddl_admin_session cookie)",
            content: {
              "application/json": {
                example: { authenticated: true },
              },
            },
          },
          "401": {
            description: "Invalid passcode",
            content: {
              "application/json": {
                example: { error: "Invalid admin passcode." },
              },
            },
          },
        },
      },
      delete: {
        tags: ["Admin Auth"],
        summary: "Sign out and clear session cookie",
        responses: {
          "200": {
            description: "Signed out",
            content: {
              "application/json": {
                example: { authenticated: false },
              },
            },
          },
        },
      },
    },
    "/api/projects": {
      get: {
        tags: ["Projects"],
        summary: "List all projects & ministries",
        responses: {
          "200": {
            description: "Array of projects",
          },
        },
      },
      post: {
        tags: ["Projects"],
        summary: "Create a new project",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["title", "category"],
                properties: {
                  title: {
                    type: "string",
                    example: "Borehole Water Project, Abakpa",
                  },
                  category: {
                    type: "string",
                    example: "Empowerment & Social Projects",
                  },
                  summary: {
                    type: "string",
                    example: "Clean drinking water for 400 rural households.",
                  },
                  targetNgn: { type: "number", example: 8500000 },
                  raisedNgn: { type: "number", example: 0 },
                },
              },
            },
          },
        },
        responses: {
          "201": { description: "Project created" },
          "400": { description: "Validation error" },
        },
      },
      patch: {
        tags: ["Projects"],
        summary: "Update an existing project or toggle visibility",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["id"],
                properties: {
                  id: { type: "string", example: "adm-proj-1" },
                  status: {
                    type: "string",
                    enum: ["Published", "Draft"],
                    example: "Published",
                  },
                },
              },
            },
          },
        },
        responses: {
          "200": { description: "Project updated" },
          "404": { description: "Project not found" },
        },
      },
      delete: {
        tags: ["Projects"],
        summary: "Delete a project by id query parameter (?id=...)",
        parameters: [
          {
            name: "id",
            in: "query",
            required: true,
            schema: { type: "string", example: "adm-proj-5" },
          },
        ],
        responses: {
          "200": { description: "Project deleted" },
          "404": { description: "Project not found" },
        },
      },
    },
    "/api/appeals": {
      get: {
        tags: ["Appeals"],
        summary: "Get the featured Generalate Urgent Appeal configuration",
        responses: {
          "200": { description: "Urgent appeal object" },
        },
      },
      patch: {
        tags: ["Appeals"],
        summary: "Update Urgent Appeal copy, target/raised NGN, or homepage pin",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  targetNgn: { type: "number", example: 45000000 },
                  raisedNgn: { type: "number", example: 30000000 },
                  pinned: { type: "boolean", example: true },
                },
              },
            },
          },
        },
        responses: {
          "200": { description: "Appeal updated" },
        },
      },
    },
    "/api/donations": {
      get: {
        tags: ["Donations"],
        summary: "List all recorded donations & bank deposits",
        responses: {
          "200": { description: "Array of donations" },
        },
      },
      post: {
        tags: ["Donations"],
        summary: "Record a new online gift or offline bank deposit",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["donorName", "amount"],
                properties: {
                  donorName: { type: "string", example: "Dr. Adaobi Nwachukwu" },
                  donorEmail: {
                    type: "string",
                    example: "adaobi@example.com",
                  },
                  projectTitle: {
                    type: "string",
                    example:
                      "Retirement Home (Generalate) for Elderly & Infirm Sisters",
                  },
                  currency: {
                    type: "string",
                    enum: ["NGN", "USD"],
                    example: "NGN",
                  },
                  amount: { type: "number", example: 25000 },
                  channel: { type: "string", example: "Paystack Card" },
                },
              },
            },
          },
        },
        responses: {
          "201": { description: "Donation recorded with DDL reference ID" },
          "400": { description: "Validation error" },
        },
      },
      patch: {
        tags: ["Donations"],
        summary: "Verify a donation or mark official receipt sent",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["id"],
                properties: {
                  id: { type: "string", example: "DDL-NGN-4821" },
                  status: {
                    type: "string",
                    enum: ["Verified", "Pending Verification"],
                  },
                  receiptSent: { type: "boolean", example: true },
                },
              },
            },
          },
        },
        responses: {
          "200": { description: "Donation updated" },
          "404": { description: "Donation not found" },
        },
      },
    },
    "/api/contact": {
      get: {
        tags: ["Contact"],
        summary: "List all contact inquiries",
        responses: {
          "200": { description: "Array of inquiries" },
        },
      },
      post: {
        tags: ["Contact"],
        summary: "Submit a new contact inquiry",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["name", "email", "message"],
                properties: {
                  name: { type: "string", example: "Chidi Okafor" },
                  email: { type: "string", example: "chidi@example.com" },
                  phone: { type: "string", example: "08037717508" },
                  topic: {
                    type: "string",
                    example: "Project Sponsorship & Partnership",
                  },
                  message: {
                    type: "string",
                    example: "We would like to sponsor a rural clinic.",
                  },
                },
              },
            },
          },
        },
        responses: {
          "201": { description: "Inquiry stored" },
          "400": { description: "Validation error" },
        },
      },
      patch: {
        tags: ["Contact"],
        summary: "Update inquiry status (Unread / Replied)",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["id", "status"],
                properties: {
                  id: { type: "string", example: "INQ-1700000000000" },
                  status: {
                    type: "string",
                    enum: ["Unread", "Replied"],
                    example: "Replied",
                  },
                },
              },
            },
          },
        },
        responses: {
          "200": { description: "Inquiry updated" },
          "404": { description: "Inquiry not found" },
        },
      },
    },
    "/api/portal": {
      get: {
        tags: ["Portal"],
        summary:
          "Fetch Appeal, 12 Regions, News, Congregational Prayer, FAQs & Settings",
        responses: {
          "200": { description: "Full portal configuration object" },
        },
      },
      patch: {
        tags: ["Portal"],
        summary:
          "Update Appeal, Regions, News, Prayer text, FAQs, or Portal Settings",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  prayerText: {
                    type: "string",
                    example: "Lord Jesus Christ, Divine Love Incarnate...",
                  },
                },
              },
            },
          },
        },
        responses: {
          "200": { description: "Portal settings updated" },
        },
      },
    },
  },
};

export async function GET() {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  return NextResponse.json(OPENAPI_SPEC);
}
