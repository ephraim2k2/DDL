"use client";

import { useEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

interface GsapMotionProviderProps {
  children: ReactNode;
}

export function GsapMotionProvider({ children }: GsapMotionProviderProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const ctx = gsap.context(() => {
        // 1. Hero entrance stagger (fast, never blocks visibility)
        const heroItems = gsap.utils.toArray<HTMLElement>(
          "[data-gsap='hero-stagger']"
        );
        if (heroItems.length > 0) {
          gsap.from(heroItems, {
            y: 16,
            duration: 0.55,
            stagger: 0.08,
            delay: 0.05,
            ease: "power3.out",
            clearProps: "transform",
          });
        }

        // 1b. Slow-motion Ken Burns drift on hero background image
        const heroBg = document.querySelector<HTMLElement>(
          "[data-gsap='hero-ken-burns']"
        );
        if (heroBg) {
          gsap.fromTo(
            heroBg,
            { scale: 1, x: 0, y: 0 },
            {
              scale: 1.12,
              x: -10,
              y: -8,
              duration: 18,
              ease: "sine.inOut",
              repeat: -1,
              yoyo: true,
            }
          );
        }

        // 2. Section scroll reveals (subtle motion only — never hide at opacity: 0)
        const revealEls = gsap.utils.toArray<HTMLElement>(
          "[data-gsap='reveal']"
        );
        revealEls.forEach((el) => {
          gsap.from(el, {
            y: 16,
            duration: 0.55,
            ease: "power2.out",
            clearProps: "transform",
            scrollTrigger: {
              trigger: el,
              start: "top 92%",
              once: true,
            },
          });
        });

        // 3. Staggered card / list groups (subtle motion only — never hide at opacity: 0)
        const staggerGroups = gsap.utils.toArray<HTMLElement>(
          "[data-gsap='stagger-group']"
        );
        staggerGroups.forEach((group) => {
          const items = group.querySelectorAll<HTMLElement>(
            "[data-gsap='stagger-item']"
          );
          if (items.length === 0) return;

          gsap.from(items, {
            y: 14,
            duration: 0.45,
            stagger: 0.06,
            ease: "power2.out",
            clearProps: "transform",
            scrollTrigger: {
              trigger: group,
              start: "top 92%",
              once: true,
            },
          });
        });
      }, root);

      const refreshTimer = window.setTimeout(() => {
        ScrollTrigger.refresh();
      }, 450);
      const lateRefreshTimer = window.setTimeout(() => {
        ScrollTrigger.refresh();
      }, 1300);

      return () => {
        window.clearTimeout(refreshTimer);
        window.clearTimeout(lateRefreshTimer);
        ctx.revert();
      };
    });

    return () => mm.revert();
  }, []);

  return <div ref={rootRef}>{children}</div>;
}
