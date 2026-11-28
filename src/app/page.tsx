"use client";

import { useState } from "react";
import { Navbar } from "@/components/Navbar";
import { HeroSection } from "@/components/HeroSection";
import { GsapMotionProvider } from "@/components/GsapMotionProvider";
import { DonationModal } from "@/components/DonationModal";
import { UrgentAppealBanner } from "@/components/UrgentAppealBanner";
import { ImpactStrip } from "@/components/ImpactStrip";
import { ProjectsPortfolio } from "@/components/ProjectsPortfolio";
import { AboutStatements } from "@/components/AboutStatements";
import { HeritageTimeline } from "@/components/HeritageTimeline";
import { RegionsDirectory } from "@/components/RegionsDirectory";
import { DonationSection } from "@/components/DonationSection";
import { NewsPrayersFaq } from "@/components/NewsPrayersFaq";
import { ContactSection } from "@/components/ContactSection";
import { Footer } from "@/components/Footer";

export default function HomePage() {
  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    "retirement-home-generalate"
  );
  const [donateModalOpen, setDonateModalOpen] = useState(false);

  const handleOpenDonationModal = (projectId?: string) => {
    if (projectId) {
      setSelectedProjectId(projectId);
    }
    setDonateModalOpen(true);
  };

  return (
    <GsapMotionProvider>
      <a
        href="#main-content"
        className="visually-hidden focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-md focus:bg-[#1B2A4A] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      <Navbar onDonateClick={() => handleOpenDonationModal()} />

      <main id="main-content" className="flex-1">
        <HeroSection
          onDonateClick={() => handleOpenDonationModal()}
          onSelectProjectForDonation={handleOpenDonationModal}
        />

        <UrgentAppealBanner
          onContributeClick={() =>
            handleOpenDonationModal("retirement-home-generalate")
          }
        />

        <ImpactStrip onDonateClick={() => handleOpenDonationModal()} />

        <ProjectsPortfolio
          onSelectProjectForDonation={handleOpenDonationModal}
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

      <Footer onDonateClick={() => handleOpenDonationModal()} />

      <DonationModal
        open={donateModalOpen}
        onClose={() => setDonateModalOpen(false)}
        selectedProjectId={selectedProjectId}
        onProjectChange={setSelectedProjectId}
      />
    </GsapMotionProvider>
  );
}
