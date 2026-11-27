"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import gsap from "gsap";

export function PageLoader() {
  const [visible, setVisible] = useState(true);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const logoRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const overlay = overlayRef.current;
    const logo = logoRef.current;
    if (!overlay || !logo) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion) {
      const timer = setTimeout(() => setVisible(false), 300);
      return () => clearTimeout(timer);
    }

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        onComplete: () => setVisible(false),
      });

      tl.fromTo(
        logo,
        { opacity: 0, scale: 0.92 },
        { opacity: 1, scale: 1, duration: 0.45, ease: "power2.out" }
      )
        .to(logo, {
          scale: 1.03,
          duration: 0.4,
          ease: "sine.inOut",
        })
        .to(overlay, {
          opacity: 0,
          duration: 0.35,
          ease: "power2.inOut",
        });
    }, overlayRef);

    return () => ctx.revert();
  }, []);

  if (!visible) return null;

  return (
    <div
      ref={overlayRef}
      role="status"
      aria-label="Loading Daughters of Divine Love portal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#FAF8F3]"
    >
      <div ref={logoRef}>
        <Image
          src="/images/ddl-logo.png"
          alt="Congregation of the Daughters of Divine Love"
          width={140}
          height={100}
          priority
          className="h-24 w-auto object-contain"
        />
      </div>
    </div>
  );
}
