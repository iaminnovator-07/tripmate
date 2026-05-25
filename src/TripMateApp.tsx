import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/components/AuthProvider";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AppShell } from "@/components/AppShell";
import { FirebaseSetupNotice } from "@/components/FirebaseSetupNotice";
import { firebaseConfigured } from "@/lib/firebase";

import Splash from "@/pages/Splash";
import LandingPage from "@/components/LandingPage";
import { ProfileSettings } from "@/components/ProfileSettings";
import Login from "@/pages/Login";
import Signup from "@/pages/Signup";
import ForgotPassword from "@/pages/ForgotPassword";
import Dashboard from "@/pages/Dashboard";
import CreateTrip from "@/pages/CreateTrip";
import TripDetails from "@/pages/TripDetails";
import JoinTrip from "@/pages/JoinTrip";
import Invoice from "@/pages/Invoice";

function Shell({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}

export default function TripMateApp() {
  if (!firebaseConfigured) return <FirebaseSetupNotice />;
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Splash />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/forgot" element={<ForgotPassword />} />
          <Route path="/join/:code" element={<JoinTrip />} />
          <Route path="/landing" element={<LandingPage />} />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Shell>
                  <ProfileSettings />
                </Shell>
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Shell>
                  <Dashboard />
                </Shell>
              </ProtectedRoute>
            }
          />
          <Route
            path="/trips/new"
            element={
              <ProtectedRoute>
                <Shell>
                  <CreateTrip />
                </Shell>
              </ProtectedRoute>
            }
          />
          <Route
            path="/trips/:id"
            element={
              <ProtectedRoute>
                <Shell>
                  <TripDetails />
                </Shell>
              </ProtectedRoute>
            }
          />
          <Route
            path="/trips/:id/invoice"
            element={
              <ProtectedRoute>
                <Shell>
                  <Invoice />
                </Shell>
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
