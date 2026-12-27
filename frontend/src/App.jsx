import { BrowserRouter, Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { ShieldAlert, ArrowRight } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { CampusProvider } from './context/CampusContext.jsx';
import { NotificationProvider } from './context/NotificationContext.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { CurtainRevealProvider } from './context/CurtainRevealContext.jsx';
import { GlobalLightTunnel } from './components/effects/GlobalLightTunnel.jsx';
import { Layout } from './components/Layout.jsx';
import { ToastContainer } from './components/ToastContainer.jsx';
import { Card } from './components/ui/Card.jsx';
import { primaryBtnClass, secondaryBtnClass } from './components/ui/EmptyState.jsx';
import { canAccessRoute, getRoleConfig } from './lib/roles.js';

import { OverviewPage } from './pages/OverviewPage.jsx';
import { ElectricityPage } from './pages/ElectricityPage.jsx';
import { WaterPage } from './pages/WaterPage.jsx';
import { WastePage } from './pages/WastePage.jsx';
import { AiPage } from './pages/AiPage.jsx';
import { LeaderboardPage } from './pages/LeaderboardPage.jsx';
import { ImpactPage } from './pages/ImpactPage.jsx';
import { CarbonFootprintPage } from './pages/CarbonFootprintPage.jsx';
import { ActionsPage } from './pages/ActionsPage.jsx';
import { NotificationsPage } from './pages/NotificationsPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { WelcomePage } from './pages/WelcomePage.jsx';
import { SettingsPage } from './pages/SettingsPage.jsx';
import { WeeklyDepartmentDataPage } from './pages/WeeklyDepartmentDataPage.jsx';

function ShellRoute({ children }) {
  const { user } = useAuth();
  const { pathname } = useLocation();

  if (user && !canAccessRoute(user.role, pathname)) {
    const roleCfg = getRoleConfig(user.role);
    return (
      <Layout>
        <div className="max-w-lg mx-auto py-12">
          <Card className="p-8 text-center">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center mx-auto mb-4">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold text-[#F8FAFC]">Restricted Workspace</h2>
            <p className="text-sm text-[#94A3B8] mt-2 leading-relaxed">
              You are signed in as <strong>{roleCfg.label}</strong>. This section is outside your assigned department permissions.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link to={roleCfg.defaultRoute} className={primaryBtnClass}>
                Go to {roleCfg.shortLabel} Workspace
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/login" className={secondaryBtnClass}>
                Switch Role
              </Link>
            </div>
          </Card>
        </div>
      </Layout>
    );
  }

  return <Layout>{children}</Layout>;
}

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <AuthProvider>
          <CampusProvider>
            <NotificationProvider>
              <GlobalLightTunnel />
              <CurtainRevealProvider>
              <div className="relative z-10 min-h-screen">
              <Routes>
                <Route path="/" element={<Navigate to="/welcome" replace />} />
                <Route path="/welcome" element={<WelcomePage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/dashboard" element={<ShellRoute><OverviewPage /></ShellRoute>} />
                <Route path="/electricity" element={<ShellRoute><ElectricityPage /></ShellRoute>} />
                <Route path="/water" element={<ShellRoute><WaterPage /></ShellRoute>} />
                <Route path="/waste" element={<ShellRoute><WastePage /></ShellRoute>} />
                <Route path="/ai" element={<ShellRoute><AiPage /></ShellRoute>} />
                <Route path="/leaderboard" element={<ShellRoute><LeaderboardPage /></ShellRoute>} />
                <Route path="/impact" element={<ShellRoute><ImpactPage /></ShellRoute>} />
                <Route path="/carbon" element={<ShellRoute><CarbonFootprintPage /></ShellRoute>} />
                <Route path="/actions" element={<ShellRoute><ActionsPage /></ShellRoute>} />
                <Route path="/notifications" element={<ShellRoute><NotificationsPage /></ShellRoute>} />
                <Route path="/settings" element={<ShellRoute><SettingsPage /></ShellRoute>} />
                <Route path="/department-data" element={<ShellRoute><WeeklyDepartmentDataPage /></ShellRoute>} />
                <Route path="*" element={<Navigate to="/welcome" replace />} />
              </Routes>
              </div>
              <ToastContainer />
              </CurtainRevealProvider>
            </NotificationProvider>
          </CampusProvider>
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}
