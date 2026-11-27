"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Image from "next/image";

export function RouteTransitionLoader() {
  const pathname = usePathname();
  const [navigating, setNavigating] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevPathnameRef = useRef(pathname);

  useEffect(() => {
    if (prevPathnameRef.current !== pathname) {
      prevPathnameRef.current = pathname;
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      const doneTimer = setTimeout(() => setNavigating(false), 180);
      return () => clearTimeout(doneTimer);
    }
  }, [pathname]);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

      const anchor = (e.target as HTMLElement | null)?.closest("a");
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (
        !href ||
        anchor.target === "_blank" ||
        anchor.hasAttribute("download") ||
        href.startsWith("#") ||
        href.startsWith("mailto:") ||
        href.startsWith("tel:") ||
        href.startsWith("http")
      ) {
        return;
      }

      const targetPath = href.split("#")[0]?.split("?")[0] || "/";
      if (targetPath === pathname) return;

      setNavigating(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        setNavigating(false);
      }, 6000);
    };

    document.addEventListener("click", handleClick, true);
    return () => {
      document.removeEventListener("click", handleClick, true);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [pathname]);

  if (!navigating) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading page"
      className="pointer-events-none fixed inset-0 z-50"
    >
      {/* Top Marian Blue progress bar */}
      <div className="h-1 w-full bg-[#DCE3EC] overflow-hidden">
        <div className="h-full w-1/2 animate-pulse bg-[#002B5C]" />
      </div>

      {/* Centered logo-only loader */}
      <div className="flex h-full w-full items-center justify-center bg-[#FAF8F3]/75 backdrop-blur-xs">
        <Image
          src="/images/ddl-logo.png"
          alt="Daughters of Divine Love"
          width={140}
          height={46}
          priority
          className="h-14 w-auto object-contain animate-pulse"
        />
      </div>
    </div>
  );
}
