import { Suspense, lazy, useEffect } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";
import { DashboardSkeleton } from "./components/Skeletons";
import { useAuth } from "./context/AuthContext";

const LoginPage = lazy(() => import("./pages/LoginPage"));
const DashboardPage = lazy(() => import("./pages/DashboardPage"));
const InboxPage = lazy(() => import("./pages/InboxPage"));
const BoardPage = lazy(() => import("./pages/BoardPage"));
const SettingsPage = lazy(() => import("./pages/SettingsPage"));

function DemoAutoEntry() {
  const { enterDemoMode } = useAuth();
  useEffect(() => {
    enterDemoMode();
  }, [enterDemoMode]);
  return <Navigate to="/" replace />;
}

export default function App() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 p-6 dark:bg-slate-950">
          <DashboardSkeleton />
        </div>
      }
    >
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/demo" element={<DemoAutoEntry />} />

        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route index element={<DashboardPage />} />
          <Route path="inbox" element={<InboxPage />} />
          <Route path="board" element={<BoardPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
