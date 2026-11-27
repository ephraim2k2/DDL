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
        // 1. Hero entrance stagger (timed right as the logo loader fades out)
        const heroItems = gsap.utils.toArray<HTMLElement>(
          "[data-gsap='hero-stagger']"
        );
        if (heroItems.length > 0) {
          gsap.from(heroItems, {
            y: 24,
            opacity: 0,
            duration: 0.75,
            stagger: 0.1,
            delay: 0.95,
            ease: "power3.out",
            clearProps: "transform,opacity",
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

        // 2. Section scroll reveals (play once and stay visible)
        const revealEls = gsap.utils.toArray<HTMLElement>(
          "[data-gsap='reveal']"
        );
        revealEls.forEach((el) => {
          gsap.from(el, {
            y: 24,
            opacity: 0,
            duration: 0.65,
            ease: "power2.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: el,
              start: "top 88%",
              once: true,
            },
          });
        });

        // 3. Staggered card / list groups (play once and stay visible)
        const staggerGroups = gsap.utils.toArray<HTMLElement>(
          "[data-gsap='stagger-group']"
        );
        staggerGroups.forEach((group) => {
          const items = group.querySelectorAll<HTMLElement>(
            "[data-gsap='stagger-item']"
          );
          if (items.length === 0) return;

          gsap.from(items, {
            y: 20,
            opacity: 0,
            duration: 0.55,
            stagger: 0.08,
            ease: "power2.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: group,
              start: "top 88%",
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
