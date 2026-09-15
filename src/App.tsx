import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { LandingPage } from './pages/LandingPage';
import { EmergencyPage } from './pages/EmergencyPage';
import { AgencyPage } from './pages/AgencyPage';
import { VolunteerPage } from './pages/VolunteerPage';
import { AdminPage } from './pages/AdminPage';
import { ResponderPage } from './pages/ResponderPage';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/emergency" element={<EmergencyPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/agency" element={<AgencyPage />} />
        <Route path="/responder" element={<ResponderPage />} />
        <Route path="/volunteer" element={<VolunteerPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
