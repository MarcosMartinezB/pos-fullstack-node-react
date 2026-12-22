import { useEffect, useState } from "react";
import type { SyntheticEvent } from "react";
import { Plus, Users } from "lucide-react";
import { apiFetch } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import type { DiningTable, TableStatus } from "../types";

const STATUS_META: Record<TableStatus, { label: string; dot: string; badge: string }> = {
  AVAILABLE: { label: "Disponible", dot: "bg-emerald-600", badge: "bg-emerald-50 text-emerald-800 border-emerald-200" },
  OCCUPIED: { label: "Ocupada", dot: "bg-amber-500", badge: "bg-amber-50 text-amber-800 border-amber-200" },
  RESERVED: { label: "Reservada", dot: "bg-zinc-500", badge: "bg-zinc-100 text-zinc-700 border-zinc-300" },
};

export function TablesPage() {
  const { user } = useAuth();
  const [tables, setTables] = useState<DiningTable[]>([]);
  const [number, setNumber] = useState("");
  const [code, setCode] = useState("");
  const [capacity, setCapacity] = useState("4");
  const [error, setError] = useState<string | null>(null);

  async function loadTables() {
    const query = user?.role === "ADMIN" ? "?includeInactive=true" : "";
    const res = await apiFetch<{ tables: DiningTable[] }>(`/tables${query}`);
    setTables(res.tables);
  }

  useEffect(() => {
    loadTables().catch((err) => setError(err.message));
  }, []);

  async function handleCreateTable(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch("/tables", {
        method: "POST",
        body: JSON.stringify({
          number: Number(number),
          code: code.trim() || undefined,
          capacity: Number(capacity),
        }),
      });
      setNumber("");
      setCode("");
      setCapacity("4");
      await loadTables();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al crear mesa");
    }
  }

  async function handleStatus(id: string, status: TableStatus) {
    setError(null);
    try {
      await apiFetch(`/tables/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      await loadTables();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al actualizar mesa");
    }
  }

  async function handleToggleActive(table: DiningTable) {
    setError(null);
    try {
      await apiFetch(`/tables/${table.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !table.isActive }),
      });
      await loadTables();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al cambiar estado de mesa");
    }
  }

  return (
    <div className="max-w-6xl space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-zinc-900 tracking-tight">Salón y Mesas</h2>
        <p className="text-sm text-zinc-500">Control táctil de ocupación y mantenedor de mesas.</p>
      </div>

      {error && (
        <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-2.5">
          {error}
        </p>
      )}

      {user?.role === "ADMIN" && (
        <form onSubmit={handleCreateTable} className="bg-white border border-zinc-200 rounded-xl p-4 flex flex-wrap items-end gap-3">
          <div>
            <label className="block text-xs font-medium text-zinc-600 mb-1">N° Correlativo</label>
            <input
              type="number"
              required
              min={1}
              max={500}
              value={number}
              onChange={(e) => setNumber(e.target.value)}
              placeholder="Ej. 16"
              className="w-28 h-10 rounded-lg border border-zinc-300 px-3 text-sm focus:border-zinc-900 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600 mb-1">Código Salón</label>
            <input
              type="text"
              maxLength={10}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Ej. D1"
              className="w-28 h-10 rounded-lg border border-zinc-300 px-3 text-sm uppercase focus:border-zinc-900 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600 mb-1">Capacidad</label>
            <input
              type="number"
              required
              min={1}
              max={50}
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
              className="w-24 h-10 rounded-lg border border-zinc-300 px-3 text-sm focus:border-zinc-900 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="h-10 inline-flex items-center gap-1.5 rounded-lg bg-zinc-950 hover:bg-zinc-800 text-white px-4 text-sm font-medium cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Agregar mesa
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {tables.map((table) => {
          const meta = STATUS_META[table.status];
          const active = table.isActive !== false;
          return (
            <div
              key={table.id}
              className={`bg-white border rounded-xl p-5 space-y-4 ${
                active ? "border-zinc-200" : "border-zinc-200 opacity-55"
              }`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-lg font-bold text-zinc-900">
                    Mesa {table.code || `#${table.number}`}
                  </h3>
                  <p className="text-xs text-zinc-500 flex items-center gap-1 mt-0.5">
                    <Users className="w-3.5 h-3.5" />
                    {table.capacity} personas
                  </p>
                </div>
                <span className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-md border ${meta.badge}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
                  {meta.label}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-zinc-100">
                {(["AVAILABLE", "OCCUPIED", "RESERVED"] as TableStatus[]).map((st) => (
                  <button
                    key={st}
                    onClick={() => handleStatus(table.id, st)}
                    disabled={!active || table.status === st}
                    className="h-10 rounded-lg border border-zinc-200 text-xs font-medium text-zinc-700 hover:bg-zinc-100 disabled:opacity-40 cursor-pointer"
                  >
                    {STATUS_META[st].label}
                  </button>
                ))}
              </div>

              {user?.role === "ADMIN" && (
                <button
                  onClick={() => handleToggleActive(table)}
                  className="w-full text-xs font-medium text-zinc-500 hover:text-zinc-900 pt-1 cursor-pointer"
                >
                  {active ? "Deshabilitar mesa" : "Habilitar mesa"}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
