"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatedBackground } from "@/components/portfolio/effects/animated-background";
import { MobileNav } from "@/components/portfolio/mobile-nav";
import { buttonVariants } from "@/components/ui/button";
import { PROJECTS_LINK, type SectionNavItem } from "@/lib/portfolio/nav";
import { cn } from "cn";

const HEADER_CLEARANCE_PX = 16;
const END_OF_PAGE_TOLERANCE_PX = 1;

function resolveHashId(hash: string, sections: readonly SectionNavItem[]) {
  const rawId = hash.startsWith("#") ? hash.slice(1) : hash;
  if (rawId.length === 0) {
    return null;
  }
  return sections.find((section) => section.id === rawId)?.id ?? null;
}

function currentSectionFromScroll(sections: readonly SectionNavItem[]) {
  if (sections.length === 0) {
    return null;
  }

  const header = document.querySelector("header");
  const headerHeight = header instanceof HTMLElement ? header.getBoundingClientRect().height : 0;
  const offsetY = window.scrollY + headerHeight + HEADER_CLEARANCE_PX;
  const viewportBottom = window.scrollY + window.innerHeight;
  const pageBottom = document.documentElement.scrollHeight;

  if (viewportBottom >= pageBottom - END_OF_PAGE_TOLERANCE_PX) {
    return sections[sections.length - 1]?.id ?? null;
  }

  let currentId: SectionNavItem["id"] | null = null;
  for (const section of sections) {
    const element = document.getElementById(section.id);
    if (!(element instanceof HTMLElement)) {
      continue;
    }

    const top = element.getBoundingClientRect().top + window.scrollY;
    if (top <= offsetY) {
      currentId = section.id;
      continue;
    }

    break;
  }

  return currentId;
}

export function SectionNav({ sections }: { sections: SectionNavItem[] }) {
  const [currentId, setCurrentId] = useState<SectionNavItem["id"] | null>(null);

  useEffect(() => {
    let frame = 0;
    const updateCurrent = () => {
      const currentFromHash = resolveHashId(window.location.hash, sections);
      setCurrentId(currentFromHash ?? currentSectionFromScroll(sections));
    };

    const scheduleUpdate = () => {
      if (frame !== 0) {
        return;
      }
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        updateCurrent();
      });
    };

    scheduleUpdate();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate);
    window.addEventListener("hashchange", updateCurrent);

    return () => {
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      window.removeEventListener("hashchange", updateCurrent);
      if (frame !== 0) {
        window.cancelAnimationFrame(frame);
      }
    };
  }, [sections]);

  return (
    <>
      <nav aria-label="Primary" className="hidden shrink-0 items-center gap-1 md:flex">
        <AnimatedBackground currentId={currentId}>
          {sections.map((section) => (
            <a
              key={section.id}
              data-id={section.id}
              href={`#${section.id}`}
              aria-current={currentId === section.id ? "location" : undefined}
              className={cn(
                buttonVariants({ variant: "ghost" }),
                "aria-[current=location]:font-semibold aria-[current=location]:underline aria-[current=location]:underline-offset-4",
              )}
            >
              {section.label}
            </a>
          ))}
        </AnimatedBackground>
        {/* Published projects are read per request, so the entry point is never prefetched. */}
        <Link
          href={PROJECTS_LINK.href}
          prefetch={false}
          className={buttonVariants({ variant: "ghost" })}
        >
          {PROJECTS_LINK.label}
        </Link>
      </nav>
      <MobileNav sections={sections} currentId={currentId} />
    </>
  );
}
