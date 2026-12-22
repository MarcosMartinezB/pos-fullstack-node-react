import type { ReactNode } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { Layout } from "./components/Layout";
import { LoginPage } from "./pages/LoginPage";
import { PosPage } from "./pages/PosPage";
import { KitchenPage } from "./pages/KitchenPage";
import { TablesPage } from "./pages/TablesPage";
import { ShiftsPage } from "./pages/ShiftsPage";
import { CatalogPage } from "./pages/CatalogPage";
import { UsersPage } from "./pages/UsersPage";
import { ReportsPage } from "./pages/ReportsPage";
import { AuditPage } from "./pages/AuditPage";
import type { Role } from "./types";

function RequireRole({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/" replace />;
  if (!roles.includes(user.role)) {
    const fallback = user.role === "COCINERO" ? "/kitchen" : "/pos";
    return <Navigate to={fallback} replace />;
  }
  return <>{children}</>;
}

function AppRoutes() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-zinc-500">
        Cargando sesión...
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  const defaultRoute = user.role === "COCINERO" ? "/kitchen" : "/pos";

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route
          path="/pos"
          element={
            <RequireRole roles={["ADMIN", "CAJERO", "MESERO"]}>
              <PosPage />
            </RequireRole>
          }
        />
        <Route
          path="/kitchen"
          element={
            <RequireRole roles={["ADMIN", "COCINERO"]}>
              <KitchenPage />
            </RequireRole>
          }
        />
        <Route
          path="/tables"
          element={
            <RequireRole roles={["ADMIN", "CAJERO", "MESERO"]}>
              <TablesPage />
            </RequireRole>
          }
        />
        <Route
          path="/shifts"
          element={
            <RequireRole roles={["ADMIN", "CAJERO"]}>
              <ShiftsPage />
            </RequireRole>
          }
        />
        <Route
          path="/reports"
          element={
            <RequireRole roles={["ADMIN", "CAJERO"]}>
              <ReportsPage />
            </RequireRole>
          }
        />
        <Route
          path="/catalog"
          element={
            <RequireRole roles={["ADMIN"]}>
              <CatalogPage />
            </RequireRole>
          }
        />
        <Route
          path="/users"
          element={
            <RequireRole roles={["ADMIN"]}>
              <UsersPage />
            </RequireRole>
          }
        />
        <Route
          path="/audit"
          element={
            <RequireRole roles={["ADMIN"]}>
              <AuditPage />
            </RequireRole>
          }
        />
        <Route path="*" element={<Navigate to={defaultRoute} replace />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
