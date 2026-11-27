"use client";

import { useState } from "react";
import { Navbar } from "@/components/Navbar";
import { HeroSection } from "@/components/HeroSection";
import { UrgentAppealBanner } from "@/components/UrgentAppealBanner";
import { ImpactStrip } from "@/components/ImpactStrip";
import { AboutStatements } from "@/components/AboutStatements";
import { HeritageTimeline } from "@/components/HeritageTimeline";
import { ProjectsPortfolio } from "@/components/ProjectsPortfolio";
import { RegionsDirectory } from "@/components/RegionsDirectory";
import { DonationSection } from "@/components/DonationSection";
import { NewsPrayersFaq } from "@/components/NewsPrayersFaq";
import { ContactSection } from "@/components/ContactSection";
import { Footer } from "@/components/Footer";
import { GsapMotionProvider } from "@/components/GsapMotionProvider";
import { PageLoader } from "@/components/PageLoader";

export default function HomePage() {
  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    "retirement-home-generalate"
  );

  const handleSelectProjectForDonation = (projectId: string) => {
    setSelectedProjectId(projectId);
    const donateEl = document.getElementById("donate");
    donateEl?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <GsapMotionProvider>
      <PageLoader />

      <a
        href="#main-content"
        className="visually-hidden focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-md focus:bg-[#1B2A4A] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      <Navbar />

      <main id="main-content" className="flex-1">
        <HeroSection
          onSelectProjectForDonation={handleSelectProjectForDonation}
        />

        <UrgentAppealBanner
          onContributeClick={() =>
            handleSelectProjectForDonation("retirement-home-generalate")
          }
        />

        <ImpactStrip />

        <ProjectsPortfolio
          onSelectProjectForDonation={handleSelectProjectForDonation}
        />

        <AboutStatements />

        <HeritageTimeline />

        <RegionsDirectory />

        <DonationSection
          selectedProjectId={selectedProjectId}
          onProjectChange={setSelectedProjectId}
        />

        <NewsPrayersFaq />

        <ContactSection />
      </main>

      <Footer />
    </GsapMotionProvider>
  );
}
