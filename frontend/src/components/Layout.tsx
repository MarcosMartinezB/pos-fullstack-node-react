import { NavLink, Outlet } from "react-router-dom";
import {
  BarChart3,
  ChefHat,
  CreditCard,
  LayoutGrid,
  LogOut,
  Package,
  ShieldCheck,
  ShoppingBag,
  Terminal,
  Users,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import type { Role } from "../types";

interface NavItem {
  to: string;
  label: string;
  icon: typeof ShoppingBag;
  roles: Role[];
}

const NAV_ITEMS: NavItem[] = [
  { to: "/pos", label: "Terminal POS", icon: ShoppingBag, roles: ["ADMIN", "CAJERO", "MESERO"] },
  { to: "/kitchen", label: "Monitor Cocina", icon: ChefHat, roles: ["ADMIN", "COCINERO"] },
  { to: "/tables", label: "Salón y Mesas", icon: LayoutGrid, roles: ["ADMIN", "CAJERO", "MESERO"] },
  { to: "/shifts", label: "Caja y Cobros", icon: CreditCard, roles: ["ADMIN", "CAJERO"] },
  { to: "/reports", label: "Reportes", icon: BarChart3, roles: ["ADMIN", "CAJERO"] },
  { to: "/catalog", label: "Mantenedor Catálogo", icon: Package, roles: ["ADMIN"] },
  { to: "/users", label: "Usuarios RBAC", icon: Users, roles: ["ADMIN"] },
  { to: "/audit", label: "Auditoría", icon: ShieldCheck, roles: ["ADMIN"] },
];

const ROLE_LABELS: Record<Role, string> = {
  ADMIN: "Administrador",
  CAJERO: "Cajero",
  COCINERO: "Cocina KDS",
  MESERO: "Mesero",
};

export function Layout() {
  const { user, logout } = useAuth();
  if (!user) return null;

  const visibleNav = NAV_ITEMS.filter((item) => item.roles.includes(user.role));
  const initials = user.name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <div className="min-h-screen flex bg-zinc-100">
      <aside className="w-64 bg-zinc-950 text-zinc-300 flex flex-col justify-between shrink-0 border-r border-zinc-800 print:hidden">
        <div>
          <div className="px-5 py-5 border-b border-zinc-800/90 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-zinc-900 border border-zinc-700 flex items-center justify-center text-white">
              <Terminal className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-zinc-400">
                POS Terminal
              </p>
              <h1 className="text-sm font-semibold text-white leading-tight">
                Gestión Comercial
              </h1>
            </div>
          </div>

          <nav className="p-3 space-y-1">
            {visibleNav.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3.5 py-3 rounded-lg text-sm font-medium transition-all ${
                      isActive
                        ? "bg-zinc-800 text-white shadow-sm ring-1 ring-zinc-700"
                        : "text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100"
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-zinc-800/90 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center text-xs font-semibold text-white shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-white truncate">{user.name}</p>
              <p className="text-xs text-zinc-400">{ROLE_LABELS[user.role]}</p>
            </div>
          </div>

          <button
            onClick={logout}
            className="w-full h-10 flex items-center justify-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900 px-3 text-xs font-medium text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Cerrar sesión
          </button>
        </div>
      </aside>

      <main className="flex-1 p-6 lg:p-8 overflow-y-auto print:p-0">
        <Outlet />
      </main>
    </div>
  );
}
