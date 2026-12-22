import { useEffect, useState } from "react";
import { Check, ChefHat, RefreshCw } from "lucide-react";
import { apiFetch } from "../lib/api";
import { formatTime } from "../lib/format";
import type { Order, OrderStatus } from "../types";

export function KitchenPage() {
  const [kitchenOrders, setKitchenOrders] = useState<Order[]>([]);
  const [readyOrders, setReadyOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadOrders() {
    try {
      const [kdsRes, readyRes] = await Promise.all([
        apiFetch<{ orders: Order[] }>("/orders?kitchen=true"),
        apiFetch<{ orders: Order[] }>("/orders?status=READY"),
      ]);
      setKitchenOrders(kdsRes.orders);
      setReadyOrders(readyRes.orders);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al cargar cocina");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOrders();
    const interval = setInterval(loadOrders, 10000);
    return () => clearInterval(interval);
  }, []);

  async function changeStatus(orderId: string, status: OrderStatus) {
    await apiFetch(`/orders/${orderId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
    await loadOrders();
  }

  return (
    <div className="max-w-6xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-stone-900 flex items-center gap-2">
            <ChefHat className="w-5 h-5 text-emerald-800" />
            Monitor de Cocina (KDS)
          </h2>
          <p className="text-sm text-stone-500">
            Se actualiza automáticamente cada 10 segundos.
          </p>
        </div>
        <button
          onClick={loadOrders}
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

      {loading ? (
        <p className="text-sm text-stone-500">Cargando comandas...</p>
      ) : kitchenOrders.length === 0 ? (
        <div className="bg-white border border-stone-200 rounded-xl p-10 text-center text-sm text-stone-500">
          Sin comandas pendientes en cocina.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {kitchenOrders.map((order) => (
            <div
              key={order.id}
              className="bg-white border border-stone-200 rounded-xl p-5 flex flex-col justify-between shadow-sm"
            >
              <div>
                <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                  <div>
                    <span className="text-lg font-semibold text-stone-900">
                      Pedido #{order.orderNumber}
                    </span>
                    <p className="text-xs text-stone-500">
                      {order.table ? `Mesa ${order.table.code || `#${order.table.number}`}` : "Retiro en barra"} · {formatTime(order.createdAt)}
                    </p>
                  </div>
                  <span className="text-xs font-medium px-2.5 py-1 rounded-md bg-amber-50 text-amber-800 border border-amber-200">
                    En preparación
                  </span>
                </div>

                <ul className="mt-3 space-y-2">
                  {order.items
                    .filter((item) => item.product?.requiresKitchen !== false)
                    .map((item) => (
                      <li key={item.id} className="flex items-baseline gap-2 text-sm">
                        <span className="font-semibold text-emerald-800 w-6">
                          {item.quantity}x
                        </span>
                        <span className="text-stone-800">{item.product?.name}</span>
                      </li>
                    ))}
                </ul>

                {order.notes && (
                  <p className="mt-3 text-xs bg-stone-50 border border-stone-200 rounded-lg px-3 py-2 text-stone-700">
                    Nota: {order.notes}
                  </p>
                )}
              </div>

              <button
                onClick={() => changeStatus(order.id, "READY")}
                className="mt-5 w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white py-2.5 text-sm font-medium transition-colors cursor-pointer"
              >
                <Check className="w-4 h-4" />
                Marcar listo
              </button>
            </div>
          ))}
        </div>
      )}

      {readyOrders.length > 0 && (
        <div className="space-y-3 pt-2">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-stone-500">
            Listos para retirar / entregar ({readyOrders.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {readyOrders.map((order) => (
              <div
                key={order.id}
                className="bg-white border border-emerald-200 rounded-xl p-4 flex items-center justify-between"
              >
                <div>
                  <p className="font-semibold text-stone-900">Pedido #{order.orderNumber}</p>
                  <p className="text-xs text-stone-500">
                    {order.table ? `Mesa #${order.table.number}` : "Retiro en barra"}
                  </p>
                </div>
                <button
                  onClick={() => changeStatus(order.id, "DELIVERED")}
                  className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100 cursor-pointer"
                >
                  Entregado
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
