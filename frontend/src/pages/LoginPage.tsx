import { useState } from "react";
import type { SyntheticEvent } from "react";
import { Terminal } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const DEMO_ACCOUNTS = [
  { label: "Admin", email: "admin@safari-pos.cl" },
  { label: "Cajero", email: "cajero@safari-pos.cl" },
  { label: "Mesero", email: "mesero@safari-pos.cl" },
  { label: "Cocina", email: "cocinero@safari-pos.cl" },
];

export function LoginPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState("admin@safari-pos.cl");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await login(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al iniciar sesión");
    } finally {
      setSubmitting(false);
    }
  }

  async function quickLogin(demoEmail: string) {
    setError(null);
    setEmail(demoEmail);
    setPassword("Safari2026!");
    setSubmitting(true);
    try {
      await login(demoEmail, "Safari2026!");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al iniciar sesión");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-zinc-100">
      <div className="hidden lg:flex flex-col justify-between bg-zinc-950 text-zinc-200 p-12 border-r border-zinc-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-zinc-900 border border-zinc-700 flex items-center justify-center text-white">
            <Terminal className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-zinc-400">
              POS Terminal
            </p>
            <p className="text-sm font-medium text-white">Gestión Comercial &amp; KDS</p>
          </div>
        </div>

        <div className="max-w-md space-y-4">
          <h2 className="text-3xl font-semibold text-white tracking-tight leading-tight">
            Terminal táctil, control de salón y cocina en una arquitectura desacoplada.
          </h2>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Lectura de código de barras, control RBAC por perfil, transacciones ACID en PostgreSQL, arqueo de caja con consumo interno nominal, comprobantes térmicos de 80 mm y auditoría inmutable.
          </p>
          <div className="flex flex-wrap gap-2 pt-2">
            {["Node.js + TypeScript", "Express + Zod", "Prisma + PostgreSQL", "React + Tailwind"].map((tech) => (
              <span
                key={tech}
                className="text-xs px-2.5 py-1 rounded-md bg-zinc-900 border border-zinc-800 text-zinc-300"
              >
                {tech}
              </span>
            ))}
          </div>
        </div>

        <p className="text-xs text-zinc-500">
          API REST · JWT Stateless · Rate Limiting · RBAC Estricto
        </p>
      </div>

      <div className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm bg-white border border-zinc-200 rounded-2xl p-8 shadow-sm">
          <div className="mb-6">
            <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500 lg:hidden">
              POS Terminal
            </p>
            <h1 className="mt-1 text-2xl font-semibold text-zinc-900 tracking-tight">
              Iniciar sesión
            </h1>
            <p className="mt-1 text-sm text-zinc-500">
              Ingresa tus credenciales para operar el terminal.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1.5">
                Correo electrónico
              </label>
              <input
                type="email"
                required
                maxLength={120}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-11 rounded-lg border border-zinc-300 px-3.5 text-sm focus:border-zinc-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1.5">
                Contraseña
              </label>
              <input
                type="password"
                required
                maxLength={72}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-11 rounded-lg border border-zinc-300 px-3.5 text-sm focus:border-zinc-900 focus:outline-none"
              />
            </div>

            {error && (
              <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-11 rounded-lg bg-zinc-950 hover:bg-zinc-800 disabled:opacity-50 text-white font-semibold text-sm transition-colors cursor-pointer"
            >
              {submitting ? "Ingresando..." : "Ingresar al terminal"}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-zinc-200">
            <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-400 mb-2.5">
              Acceso rápido demo por perfil RBAC
            </p>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  disabled={submitting}
                  onClick={() => quickLogin(acc.email)}
                  className="h-10 rounded-lg border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 hover:border-zinc-300 px-3 text-xs font-semibold text-zinc-700 transition-colors cursor-pointer"
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
