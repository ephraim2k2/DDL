"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { Navbar } from "@/components/Navbar";
import { HeroSection } from "@/components/HeroSection";
import { GsapMotionProvider } from "@/components/GsapMotionProvider";
import { DonationModal } from "@/components/DonationModal";

const UrgentAppealBanner = dynamic(() =>
  import("@/components/UrgentAppealBanner").then((m) => m.UrgentAppealBanner)
);
const ImpactStrip = dynamic(() =>
  import("@/components/ImpactStrip").then((m) => m.ImpactStrip)
);
const ProjectsPortfolio = dynamic(() =>
  import("@/components/ProjectsPortfolio").then((m) => m.ProjectsPortfolio)
);
const AboutStatements = dynamic(() =>
  import("@/components/AboutStatements").then((m) => m.AboutStatements)
);
const HeritageTimeline = dynamic(() =>
  import("@/components/HeritageTimeline").then((m) => m.HeritageTimeline)
);
const RegionsDirectory = dynamic(() =>
  import("@/components/RegionsDirectory").then((m) => m.RegionsDirectory)
);
const DonationSection = dynamic(() =>
  import("@/components/DonationSection").then((m) => m.DonationSection)
);
const NewsPrayersFaq = dynamic(() =>
  import("@/components/NewsPrayersFaq").then((m) => m.NewsPrayersFaq)
);
const ContactSection = dynamic(() =>
  import("@/components/ContactSection").then((m) => m.ContactSection)
);
const Footer = dynamic(() =>
  import("@/components/Footer").then((m) => m.Footer)
);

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
