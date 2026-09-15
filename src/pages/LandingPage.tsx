import React, { useState } from 'react';
import { Navbar } from '../components/navigation/Navbar';
import { HeroSection } from '../components/hero/HeroSection';
import { DemoVideoSection } from '../components/video/DemoVideoSection';
import { OperationalStatement } from '../components/editorial/OperationalStatement';
import { HowItWorks } from '../components/process/HowItWorks';
import { LiveResponseNetwork } from '../components/network/LiveResponseNetwork';
import { AIIntelligenceSection } from '../components/intelligence/AIIntelligenceSection';
import { ThreeSidesSection } from '../components/roles/ThreeSidesSection';
import { TrustSafetySection } from '../components/trust/TrustSafetySection';
import { FinalCTASection } from '../components/cta/FinalCTASection';
import { Footer } from '../components/footer/Footer';
import { EmergencyModal } from '../components/modals/EmergencyModal';

export const LandingPage: React.FC = () => {
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'report' | 'explore'>('report');

  const handleOpenReport = () => {
    setModalMode('report');
    setModalOpen(true);
  };

  const handleOpenExplore = () => {
    setModalMode('explore');
    setModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#0A192F] font-sans antialiased selection:bg-cyan-100 selection:text-cyan-900">
      
      {/* Sticky frosted Navbar */}
      <Navbar
        onOpenReportModal={handleOpenReport}
        onOpenExploreModal={handleOpenExplore}
      />

      {/* Main Landing Sections */}
      <main>
        {/* Section 2: Hero */}
        <HeroSection
          onOpenReportModal={handleOpenReport}
          onOpenExploreModal={handleOpenExplore}
        />

        {/* Section 2.5: SIH 2026 Live Demo Video */}
        <DemoVideoSection />

        {/* Section 3: Operational Statement */}
        <OperationalStatement />

        {/* Section 4: How It Works */}
        <HowItWorks />

        {/* Section 5: Live Response Network GIS */}
        <LiveResponseNetwork />

        {/* Section 6: AI Intelligence */}
        <AIIntelligenceSection />

        {/* Section 7: Three Sides of Response */}
        <ThreeSidesSection />

        {/* Section 8: Trust & Safety */}
        <TrustSafetySection />

        {/* Section 9: Final CTA */}
        <FinalCTASection
          onOpenReportModal={handleOpenReport}
          onOpenExploreModal={handleOpenExplore}
        />
      </main>

      {/* Footer */}
      <Footer />

      {/* Interactive Emergency / Network Modal */}
      <EmergencyModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        mode={modalMode}
      />

    </div>
  );
};
