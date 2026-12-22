import { Printer, X } from "lucide-react";
import { formatCLP } from "../lib/format";
import type { Order, PaymentMethod } from "../types";

const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  CASH: "Efectivo",
  DEBIT: "Tarjeta Débito",
  CREDIT: "Tarjeta Crédito",
  TRANSFER: "Transferencia",
  INTERNAL_CONSUMPTION: "Consumo Interno",
};

interface ReceiptModalProps {
  order: Order | null;
  onClose: () => void;
}

export function ReceiptModal({ order, onClose }: ReceiptModalProps) {
  if (!order) return null;

  const folio = `BOL-${String(order.orderNumber).padStart(5, "0")}`;
  const fecha = new Date(order.createdAt).toLocaleString("es-CL");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 print:bg-white print:p-0">
      <div className="w-full max-w-[330px] bg-white rounded-xl border border-zinc-200 shadow-2xl overflow-hidden print:border-0 print:shadow-none print:max-w-none">
        <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-200 bg-zinc-50 print:hidden">
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-600">
            Comprobante Térmico 80 mm
          </span>
          <button onClick={onClose} className="text-zinc-400 hover:text-zinc-800 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 font-mono text-xs text-zinc-900 space-y-3">
          <div className="text-center border-b border-dashed border-zinc-400 pb-3">
            <p className="text-sm font-bold tracking-tight">TERMINAL POS · COMPROBANTE</p>
            <p className="text-[11px] text-zinc-600">BOLETA INTERNA (NO TRIBUTARIA)</p>
            <p className="mt-1 font-semibold">Folio: {folio}</p>
            <p className="text-[11px] text-zinc-500">{fecha}</p>
          </div>

          <div className="space-y-0.5 text-[11px] border-b border-dashed border-zinc-400 pb-2">
            <p>Pedido: #{order.orderNumber}</p>
            <p>
              Destino:{" "}
              {order.table ? `Mesa ${order.table.code || `#${order.table.number}`}` : "Retiro en barra"}
            </p>
            {order.user && <p>Atendido por: {order.user.name}</p>}
            {order.paymentMethod && <p>Pago: {PAYMENT_LABELS[order.paymentMethod]}</p>}
            {order.consumedBy && (
              <p className="font-bold">
                Consumo de: {order.consumedBy.name} ({order.consumedBy.role})
              </p>
            )}
          </div>

          <div className="space-y-1.5 border-b border-dashed border-zinc-400 pb-3">
            {order.items.map((item) => (
              <div key={item.id} className="flex justify-between gap-2">
                <span className="truncate">
                  {item.quantity}x {item.product?.name}
                </span>
                <span className="shrink-0 tabular-nums">
                  {formatCLP(item.quantity * item.unitPrice)}
                </span>
              </div>
            ))}
          </div>

          <div className="flex justify-between text-sm font-bold pt-1">
            <span>TOTAL</span>
            <span className="tabular-nums">{formatCLP(order.total)}</span>
          </div>

          <p className="text-center text-[10px] text-zinc-500 pt-2">
            Documento emitido por Terminal POS
          </p>
        </div>

        <div className="flex gap-2 p-3 border-t border-zinc-200 bg-zinc-50 print:hidden">
          <button
            onClick={() => window.print()}
            className="flex-1 h-11 inline-flex items-center justify-center gap-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Imprimir 80 mm
          </button>
          <button
            onClick={onClose}
            className="h-11 rounded-lg border border-zinc-300 px-4 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
