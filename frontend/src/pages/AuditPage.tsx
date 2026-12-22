import { useEffect, useState } from "react";
import { RefreshCw, ShieldCheck } from "lucide-react";
import { apiFetch } from "../lib/api";
import type { AuditLog } from "../types";

export function AuditPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function loadLogs() {
    try {
      const res = await apiFetch<{ logs: AuditLog[] }>("/audit");
      setLogs(res.logs);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al cargar auditoría");
    }
  }

  useEffect(() => {
    loadLogs();
  }, []);

  return (
    <div className="max-w-6xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-stone-900 tracking-tight flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-800" />
            Registro de Auditoría Inmutable
          </h2>
          <p className="text-sm text-stone-500">
            Trazabilidad de eventos críticos financieros, pedidos y gestión de usuarios.
          </p>
        </div>
        <button
          onClick={loadLogs}
          className="inline-flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" />
          Actualizar
        </button>
      </div>

      {error && (
        <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-2.5">
          {error}
        </p>
      )}

      <div className="bg-white border border-stone-200 rounded-xl overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-stone-50 border-b border-stone-200 text-xs uppercase text-stone-500">
            <tr>
              <th className="px-4 py-3 font-medium">Fecha y hora</th>
              <th className="px-4 py-3 font-medium">Usuario</th>
              <th className="px-4 py-3 font-medium">Acción</th>
              <th className="px-4 py-3 font-medium">Entidad</th>
              <th className="px-4 py-3 font-medium">Detalles</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {logs.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-stone-400">
                  Aún no hay eventos registrados.
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log.id} className="hover:bg-stone-50">
                  <td className="px-4 py-3 text-xs text-stone-500 whitespace-nowrap tabular-nums">
                    {new Date(log.createdAt).toLocaleString("es-CL")}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-stone-900">{log.user?.name || "Sistema"}</p>
                    <p className="text-xs text-stone-400">{log.user?.role || ""}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-xs font-mono font-medium px-2 py-0.5 rounded bg-stone-100 text-stone-800 border border-stone-200">
                      {log.action}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-stone-600">{log.entity}</td>
                  <td className="px-4 py-3 text-xs font-mono text-stone-500 max-w-xs truncate">
                    {log.details ? JSON.stringify(log.details) : "—"}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
