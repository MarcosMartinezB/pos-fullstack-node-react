import { useEffect, useState } from "react";
import type { SyntheticEvent } from "react";
import { ArrowDownLeft, ArrowUpRight, CheckCircle2, CreditCard, Lock, Printer, Unlock, XCircle } from "lucide-react";
import { apiFetch } from "../lib/api";
import { formatCLP, formatTime } from "../lib/format";
import { ReceiptModal } from "../components/ReceiptModal";
import type { CashShift, Order, PaymentMethod, StaffMember } from "../types";

interface ShiftSummary {
  paidOrdersCount: number;
  totalSales: number;
  cashSales: number;
  manualIncome: number;
  manualExpense: number;
  expectedCash: number;
  difference: number;
}

const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  CASH: "Efectivo",
  DEBIT: "Débito",
  CREDIT: "Crédito",
  TRANSFER: "Transferencia",
  INTERNAL_CONSUMPTION: "Consumo Interno",
};

export function ShiftsPage() {
  const [shift, setShift] = useState<CashShift | null>(null);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [unpaidOrders, setUnpaidOrders] = useState<Order[]>([]);
  const [recentPaidOrders, setRecentPaidOrders] = useState<Order[]>([]);
  const [openingAmount, setOpeningAmount] = useState("50000");
  const [closingAmount, setClosingAmount] = useState("");
  const [closeConfirm, setCloseConfirm] = useState("");
  const [movType, setMovType] = useState<"INCOME" | "EXPENSE">("INCOME");
  const [movAmount, setMovAmount] = useState("");
  const [movReason, setMovReason] = useState("");
  const [paymentMethods, setPaymentMethods] = useState<Record<string, PaymentMethod>>({});
  const [consumers, setConsumers] = useState<Record<string, string>>({});
  const [summary, setSummary] = useState<ShiftSummary | null>(null);
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function loadData() {
    const [shiftRes, ordersRes, staffRes] = await Promise.all([
      apiFetch<{ shift: CashShift | null }>("/shifts/current"),
      apiFetch<{ orders: Order[] }>("/orders"),
      apiFetch<{ staff: StaffMember[] }>("/users/staff"),
    ]);
    setShift(shiftRes.shift);
    setStaff(staffRes.staff);
    setUnpaidOrders(ordersRes.orders.filter((o) => o.status !== "PAID" && o.status !== "CANCELLED"));
    setRecentPaidOrders(ordersRes.orders.filter((o) => o.status === "PAID").slice(0, 8));
  }

  useEffect(() => {
    loadData().catch((err) => setError(err.message));
  }, []);

  async function handleOpenShift(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSummary(null);
    try {
      await apiFetch("/shifts/open", {
        method: "POST",
        body: JSON.stringify({ openingAmount: Number(openingAmount) }),
      });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al abrir caja");
    }
  }

  async function handleAddMovement(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!shift) return;
    setError(null);
    try {
      await apiFetch(`/shifts/${shift.id}/movements`, {
        method: "POST",
        body: JSON.stringify({ type: movType, amount: Number(movAmount), reason: movReason }),
      });
      setMovAmount("");
      setMovReason("");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al registrar movimiento");
    }
  }

  async function handleCloseShift(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!shift) return;
    if (closeConfirm.trim().toUpperCase() !== "CERRAR") {
      setError('Escribe "CERRAR" en el campo de confirmación para cerrar la caja.');
      return;
    }
    setError(null);
    try {
      const res = await apiFetch<{ shift: CashShift; summary: ShiftSummary }>(
        `/shifts/${shift.id}/close`,
        {
          method: "POST",
          body: JSON.stringify({
            closingAmount: Number(closingAmount),
            confirmation: "CERRAR",
          }),
        }
      );
      setSummary(res.summary);
      setClosingAmount("");
      setCloseConfirm("");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al cerrar caja");
    }
  }

  async function handlePayOrder(orderId: string) {
    setError(null);
    const method = paymentMethods[orderId] || "CASH";
    const consumedById = consumers[orderId];

    if (method === "INTERNAL_CONSUMPTION" && !consumedById) {
      setError("Debes seleccionar qué trabajador realizó el Consumo Interno.");
      return;
    }

    try {
      const res = await apiFetch<{ order: Order }>(`/orders/${orderId}/pay`, {
        method: "POST",
        body: JSON.stringify({
          paymentMethod: method,
          ...(method === "INTERNAL_CONSUMPTION" ? { consumedById } : {}),
        }),
      });
      setReceiptOrder(res.order);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al cobrar pedido");
    }
  }

  async function handleCancelOrder(orderId: string) {
    const reason = window.prompt("Motivo obligatorio de anulación (mín. 3 caracteres):");
    if (!reason || reason.trim().length < 3) return;
    setError(null);
    try {
      await apiFetch(`/orders/${orderId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: "CANCELLED", cancelReason: reason.trim() }),
      });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al anular pedido");
    }
  }

  return (
    <div className="max-w-6xl space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-zinc-900 tracking-tight">Caja y Cobros</h2>
        <p className="text-sm text-zinc-500">
          Arqueo de turno, movimientos manuales, cobro con Consumo Interno nominal y boleta térmica 80 mm.
        </p>
      </div>

      {error && (
        <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-2.5">
          {error}
        </p>
      )}

      {summary && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 space-y-2">
          <p className="text-sm font-semibold text-emerald-900 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            Jornada cerrada · Resumen de cuadratura
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 pt-1 text-sm">
            <div>
              <p className="text-xs text-emerald-700">Pagados</p>
              <p className="font-semibold text-emerald-950">{summary.paidOrdersCount}</p>
            </div>
            <div>
              <p className="text-xs text-emerald-700">Ventas totales</p>
              <p className="font-semibold text-emerald-950 tabular-nums">{formatCLP(summary.totalSales)}</p>
            </div>
            <div>
              <p className="text-xs text-emerald-700">Efectivo ventas</p>
              <p className="font-semibold text-emerald-950 tabular-nums">{formatCLP(summary.cashSales)}</p>
            </div>
            <div>
              <p className="text-xs text-emerald-700">Mov. manuales</p>
              <p className="font-semibold text-emerald-950 tabular-nums">
                {formatCLP(summary.manualIncome - summary.manualExpense)}
              </p>
            </div>
            <div>
              <p className="text-xs text-emerald-700">Esperado</p>
              <p className="font-semibold text-emerald-950 tabular-nums">{formatCLP(summary.expectedCash)}</p>
            </div>
            <div>
              <p className="text-xs text-emerald-700">Diferencia</p>
              <p className={`font-semibold tabular-nums ${summary.difference < 0 ? "text-red-700" : "text-emerald-950"}`}>
                {formatCLP(summary.difference)}
              </p>
            </div>
          </div>
        </div>
      )}

      {!shift ? (
        <form onSubmit={handleOpenShift} className="bg-white border border-zinc-200 rounded-xl p-5 flex flex-wrap items-end gap-3">
          <div>
            <label className="block text-xs font-medium text-zinc-600 mb-1">
              Fondo inicial en efectivo (CLP)
            </label>
            <input
              type="number"
              required
              min={0}
              value={openingAmount}
              onChange={(e) => setOpeningAmount(e.target.value)}
              className="w-56 h-11 rounded-lg border border-zinc-300 px-3 text-sm focus:border-zinc-900 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="h-11 inline-flex items-center gap-2 rounded-lg bg-zinc-950 hover:bg-zinc-800 text-white px-5 text-sm font-medium cursor-pointer"
          >
            <Unlock className="w-4 h-4" />
            Abrir jornada de caja
          </button>
        </form>
      ) : (
        <div className="space-y-4">
          <div className="bg-white border border-zinc-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                Jornada abierta
              </span>
              <p className="mt-2 text-sm text-zinc-700">
                Abierta por <span className="font-semibold text-zinc-900">{shift.openedBy?.name}</span> a las {formatTime(shift.openedAt)}
              </p>
              <p className="text-sm text-zinc-500">
                Fondo inicial: <span className="font-semibold text-zinc-900 tabular-nums">{formatCLP(shift.openingAmount)}</span>
              </p>
            </div>

            <form onSubmit={handleCloseShift} className="flex flex-wrap items-end gap-2">
              <div>
                <label className="block text-xs font-medium text-zinc-600 mb-1">
                  Efectivo contado (CLP)
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  placeholder="Ej. 65000"
                  value={closingAmount}
                  onChange={(e) => setClosingAmount(e.target.value)}
                  className="w-40 h-11 rounded-lg border border-zinc-300 px-3 text-sm focus:border-zinc-900 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-600 mb-1">
                  Escribe CERRAR
                </label>
                <input
                  type="text"
                  required
                  maxLength={10}
                  placeholder="CERRAR"
                  value={closeConfirm}
                  onChange={(e) => setCloseConfirm(e.target.value)}
                  className="w-32 h-11 rounded-lg border border-zinc-300 px-3 text-sm uppercase focus:border-zinc-900 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="h-11 inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 hover:bg-zinc-100 text-zinc-900 px-4 text-sm font-medium cursor-pointer"
              >
                <Lock className="w-4 h-4" />
                Cerrar caja
              </button>
            </form>
          </div>

          <div className="bg-white border border-zinc-200 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-semibold text-zinc-900">Movimientos manuales de efectivo</h3>
            <form onSubmit={handleAddMovement} className="flex flex-wrap items-end gap-2">
              <select
                value={movType}
                onChange={(e) => setMovType(e.target.value as "INCOME" | "EXPENSE")}
                className="h-10 rounded-lg border border-zinc-300 px-3 text-sm bg-white"
              >
                <option value="INCOME">Ingreso (+)</option>
                <option value="EXPENSE">Egreso / Retiro (-)</option>
              </select>
              <input
                type="number"
                required
                min={1}
                placeholder="Monto CLP"
                value={movAmount}
                onChange={(e) => setMovAmount(e.target.value)}
                className="w-36 h-10 rounded-lg border border-zinc-300 px-3 text-sm focus:border-zinc-900 focus:outline-none"
              />
              <input
                type="text"
                required
                maxLength={150}
                placeholder="Motivo (ej. Sencillo, compra insumos)"
                value={movReason}
                onChange={(e) => setMovReason(e.target.value)}
                className="flex-1 min-w-[200px] h-10 rounded-lg border border-zinc-300 px-3 text-sm focus:border-zinc-900 focus:outline-none"
              />
              <button
                type="submit"
                className="h-10 rounded-lg bg-zinc-950 hover:bg-zinc-800 text-white px-4 text-sm font-medium cursor-pointer"
              >
                Registrar
              </button>
            </form>

            {shift.movements && shift.movements.length > 0 && (
              <div className="pt-2 divide-y divide-zinc-100">
                {shift.movements.map((m) => (
                  <div key={m.id} className="py-2 flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2 text-zinc-700">
                      {m.type === "INCOME" ? (
                        <ArrowDownLeft className="w-4 h-4 text-emerald-700" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4 text-red-600" />
                      )}
                      {m.reason}
                    </span>
                    <span className={`font-semibold tabular-nums ${m.type === "INCOME" ? "text-emerald-800" : "text-red-700"}`}>
                      {m.type === "INCOME" ? "+" : "-"}
                      {formatCLP(m.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-200">
          <h3 className="text-sm font-semibold text-zinc-900 flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-zinc-700" />
            Pedidos pendientes de cobro ({unpaidOrders.length})
          </h3>
        </div>

        {unpaidOrders.length === 0 ? (
          <p className="p-6 text-center text-sm text-zinc-400">
            No hay pedidos pendientes de pago.
          </p>
        ) : (
          <div className="divide-y divide-zinc-100">
            {unpaidOrders.map((order) => {
              const selectedMethod = paymentMethods[order.id] || "CASH";
              return (
                <div key={order.id} className="px-5 py-4 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="font-semibold text-zinc-900">
                      Pedido #{order.orderNumber} ·{" "}
                      {order.table ? `Mesa ${order.table.code || `#${order.table.number}`}` : "Retiro en barra"}
                    </p>
                    <p className="text-xs text-zinc-500">
                      {order.items.map((i) => `${i.quantity}x ${i.product?.name}`).join(", ")}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-bold text-zinc-950 mr-2 tabular-nums">
                      {formatCLP(order.total)}
                    </span>
                    <select
                      value={selectedMethod}
                      onChange={(e) =>
                        setPaymentMethods((prev) => ({
                          ...prev,
                          [order.id]: e.target.value as PaymentMethod,
                        }))
                      }
                      className="h-10 rounded-lg border border-zinc-300 px-2.5 text-sm bg-white focus:border-zinc-900 focus:outline-none"
                    >
                      {(Object.keys(PAYMENT_LABELS) as PaymentMethod[]).map((method) => (
                        <option key={method} value={method}>
                          {PAYMENT_LABELS[method]}
                        </option>
                      ))}
                    </select>

                    {selectedMethod === "INTERNAL_CONSUMPTION" && (
                      <select
                        value={consumers[order.id] || ""}
                        onChange={(e) =>
                          setConsumers((prev) => ({
                            ...prev,
                            [order.id]: e.target.value,
                          }))
                        }
                        className="h-10 rounded-lg border border-amber-400 bg-amber-50 px-2.5 text-sm text-zinc-900 focus:outline-none"
                      >
                        <option value="">¿Quién consumió? *</option>
                        {staff.map((member) => (
                          <option key={member.id} value={member.id}>
                            {member.name} ({member.role})
                          </option>
                        ))}
                      </select>
                    )}

                    <button
                      onClick={() => handlePayOrder(order.id)}
                      className="h-10 rounded-lg bg-zinc-950 hover:bg-zinc-800 text-white px-4 text-sm font-medium cursor-pointer"
                    >
                      Cobrar
                    </button>
                    <button
                      onClick={() => handleCancelOrder(order.id)}
                      title="Anular pedido"
                      className="h-10 w-10 flex items-center justify-center rounded-lg border border-zinc-200 text-zinc-400 hover:text-red-600 hover:border-red-200 cursor-pointer"
                    >
                      <XCircle className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {recentPaidOrders.length > 0 && (
        <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-zinc-200">
            <h3 className="text-sm font-semibold text-zinc-900">Últimos comprobantes emitidos</h3>
          </div>
          <div className="divide-y divide-zinc-100">
            {recentPaidOrders.map((order) => (
              <div key={order.id} className="px-5 py-3 flex items-center justify-between text-sm">
                <div>
                  <span className="font-semibold text-zinc-900">Pedido #{order.orderNumber}</span>
                  <span className="text-xs text-zinc-500 ml-2">
                    {order.paymentMethod ? PAYMENT_LABELS[order.paymentMethod] : ""}
                    {order.consumedBy ? ` · ${order.consumedBy.name}` : ""} · {formatTime(order.createdAt)}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold text-zinc-900 tabular-nums">{formatCLP(order.total)}</span>
                  <button
                    onClick={() => setReceiptOrder(order)}
                    className="h-9 inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 text-xs font-medium text-zinc-700 hover:bg-zinc-100 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Boleta 80 mm
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <ReceiptModal order={receiptOrder} onClose={() => setReceiptOrder(null)} />
    </div>
  );
}
