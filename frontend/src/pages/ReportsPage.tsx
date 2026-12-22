import { useEffect, useState } from "react";
import { BarChart3, RefreshCw } from "lucide-react";
import { apiFetch } from "../lib/api";
import { formatCLP } from "../lib/format";

interface ReportData {
  kpis: {
    totalRevenue: number;
    paidOrdersCount: number;
    pendingOrdersCount: number;
    cancelledOrdersCount: number;
    averageTicket: number;
    shiftsCount: number;
    activeTablesCount: number;
  };
  byPaymentMethod: Record<string, { count: number; total: number }>;
  topProducts: Array<{ name: string; quantity: number; revenue: number }>;
}

const METHOD_LABELS: Record<string, string> = {
  CASH: "Efectivo",
  DEBIT: "Débito",
  CREDIT: "Crédito",
  TRANSFER: "Transferencia",
  INTERNAL_CONSUMPTION: "Consumo Interno",
};

export function ReportsPage() {
  const [data, setData] = useState<ReportData | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function loadReport() {
    try {
      const res = await apiFetch<ReportData>("/reports/summary");
      setData(res);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al cargar reportes");
    }
  }

  useEffect(() => {
    loadReport();
  }, []);

  return (
    <div className="max-w-6xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-stone-900 tracking-tight flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-emerald-800" />
            Reportes y Estadísticas
          </h2>
          <p className="text-sm text-stone-500">Indicadores operativos y recaudación en tiempo real.</p>
        </div>
        <button
          onClick={loadReport}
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

      {data && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-stone-200 rounded-xl p-5">
              <p className="text-xs font-medium uppercase tracking-wider text-stone-500">Ventas totales</p>
              <p className="mt-2 text-2xl font-semibold text-stone-900 tabular-nums">
                {formatCLP(data.kpis.totalRevenue)}
              </p>
            </div>
            <div className="bg-white border border-stone-200 rounded-xl p-5">
              <p className="text-xs font-medium uppercase tracking-wider text-stone-500">Ticket promedio</p>
              <p className="mt-2 text-2xl font-semibold text-emerald-800 tabular-nums">
                {formatCLP(data.kpis.averageTicket)}
              </p>
            </div>
            <div className="bg-white border border-stone-200 rounded-xl p-5">
              <p className="text-xs font-medium uppercase tracking-wider text-stone-500">Pedidos pagados</p>
              <p className="mt-2 text-2xl font-semibold text-stone-900 tabular-nums">
                {data.kpis.paidOrdersCount}
              </p>
            </div>
            <div className="bg-white border border-stone-200 rounded-xl p-5">
              <p className="text-xs font-medium uppercase tracking-wider text-stone-500">Pendientes / Anulados</p>
              <p className="mt-2 text-2xl font-semibold text-stone-900 tabular-nums">
                {data.kpis.pendingOrdersCount}{" "}
                <span className="text-sm font-normal text-stone-400">/ {data.kpis.cancelledOrdersCount}</span>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-stone-200 rounded-xl p-5 space-y-4">
              <h3 className="text-sm font-semibold text-stone-900">Desglose por medio de pago</h3>
              {Object.keys(data.byPaymentMethod).length === 0 ? (
                <p className="text-sm text-stone-400">Sin ventas pagadas registradas aún.</p>
              ) : (
                <div className="space-y-3">
                  {Object.entries(data.byPaymentMethod).map(([method, stats]) => {
                    const pct =
                      data.kpis.totalRevenue > 0
                        ? Math.round((stats.total / data.kpis.totalRevenue) * 100)
                        : 0;
                    return (
                      <div key={method} className="space-y-1">
                        <div className="flex justify-between text-sm">
                          <span className="font-medium text-stone-800">
                            {METHOD_LABELS[method] || method}{" "}
                            <span className="text-xs text-stone-400">({stats.count})</span>
                          </span>
                          <span className="font-semibold text-stone-900 tabular-nums">
                            {formatCLP(stats.total)} · {pct}%
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-stone-100 overflow-hidden">
                          <div
                            className="h-full bg-emerald-700 rounded-full"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="bg-white border border-stone-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-stone-200">
                <h3 className="text-sm font-semibold text-stone-900">Productos más vendidos</h3>
              </div>
              {data.topProducts.length === 0 ? (
                <p className="p-5 text-sm text-stone-400">Sin ventas pagadas registradas aún.</p>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead className="bg-stone-50 border-b border-stone-200 text-xs uppercase text-stone-500">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">Producto</th>
                      <th className="px-4 py-2.5 font-medium text-right">Cant.</th>
                      <th className="px-4 py-2.5 font-medium text-right">Recaudación</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {data.topProducts.map((p) => (
                      <tr key={p.name}>
                        <td className="px-4 py-2.5 font-medium text-stone-800">{p.name}</td>
                        <td className="px-4 py-2.5 text-right tabular-nums text-stone-600">{p.quantity}</td>
                        <td className="px-4 py-2.5 text-right tabular-nums font-semibold text-stone-900">
                          {formatCLP(p.revenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
