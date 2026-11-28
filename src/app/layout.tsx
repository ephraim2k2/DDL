import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Playfair_Display, Plus_Jakarta_Sans } from "next/font/google";
import { RouteTransitionLoader } from "@/components/RouteTransitionLoader";
import "./globals.css";

const playfairDisplay = Playfair_Display({
  variable: "--font-serif",
  subsets: ["latin"],
  display: "swap",
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
});

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Daughters of Divine Love | Development Office, Nigeria",
  description:
    "Official portal of the Daughters of Divine Love (DDL) Congregation & Development Office, Nigeria. Founded July 16, 1969 — Generous Loving Response to Divine Love Incarnate.",
};

async function CspNonceBridge() {
  await connection();
  return null;
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${playfairDisplay.variable} ${plusJakartaSans.variable} scroll-smooth antialiased`}
    >
      <body className="min-h-screen flex flex-col bg-[#F7F7F4] text-[#111214] font-sans selection:bg-[#004080] selection:text-white">
        <Suspense fallback={null}>
          <CspNonceBridge />
        </Suspense>
        <RouteTransitionLoader />
        {children}
      </body>
    </html>
  );
}
