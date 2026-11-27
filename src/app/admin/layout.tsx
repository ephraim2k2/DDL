import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "DDL Admin Portal | Development Office, Nigeria",
  description:
    "Stewardship, project oversight, and verified donations ledger for the Daughters of Divine Love Development Office.",
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <div className="admin-theme min-h-screen">{children}</div>;
}
