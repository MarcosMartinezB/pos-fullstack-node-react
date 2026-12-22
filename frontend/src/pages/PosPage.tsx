import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, CheckCircle2, Minus, Plus, ScanBarcode, Search, ShoppingBag, Trash2 } from "lucide-react";
import { apiFetch } from "../lib/api";
import { formatCLP } from "../lib/format";
import type { CashShift, Category, DiningTable, Order, Product } from "../types";

interface CartItem {
  product: Product;
  quantity: number;
}

export function PosPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [tables, setTables] = useState<DiningTable[]>([]);
  const [shift, setShift] = useState<CashShift | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [search, setSearch] = useState("");
  const [barcodeInput, setBarcodeInput] = useState("");
  const [scanFeedback, setScanFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [selectedTableId, setSelectedTableId] = useState<string>("");
  const [notes, setNotes] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const barcodeRef = useRef<HTMLInputElement>(null);

  async function loadData() {
    const [catRes, prodRes, tableRes, shiftRes] = await Promise.all([
      apiFetch<{ categories: Category[] }>("/categories"),
      apiFetch<{ products: Product[] }>("/products?onlyAvailable=true"),
      apiFetch<{ tables: DiningTable[] }>("/tables"),
      apiFetch<{ shift: CashShift | null }>("/shifts/current"),
    ]);
    setCategories(catRes.categories);
    setProducts(prodRes.products);
    setTables(tableRes.tables);
    setShift(shiftRes.shift);
  }

  useEffect(() => {
    loadData().catch((err) => setError(err.message));
  }, []);

  const visibleProducts = products.filter((p) => {
    const matchesCategory = selectedCategory === "ALL" || p.categoryId === selectedCategory;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      p.name.toLowerCase().includes(q) ||
      (p.barcode && p.barcode.toLowerCase().includes(q));
    return matchesCategory && matchesSearch;
  });

  function addToCart(product: Product) {
    setSuccessMsg(null);
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, quantity: Math.min(i.quantity + 1, 99) } : i
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  }

  function handleBarcodeKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const code = barcodeInput.trim();
    if (!code) return;

    const match = products.find(
      (p) => p.barcode && p.barcode.toLowerCase() === code.toLowerCase()
    );

    if (match) {
      addToCart(match);
      setScanFeedback({ ok: true, text: `Escaneado: ${match.name} (+1)` });
    } else {
      setScanFeedback({ ok: false, text: `Código no encontrado: ${code}` });
    }
    setBarcodeInput("");
    barcodeRef.current?.focus();
  }

  function updateQty(productId: string, delta: number) {
    setCart((prev) =>
      prev
        .map((i) => (i.product.id === productId ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0)
    );
  }

  const cartQtyMap = new Map(cart.map((c) => [c.product.id, c.quantity]));
  const total = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  async function handleSubmitOrder() {
    if (cart.length === 0) return;
    setError(null);
    setSuccessMsg(null);
    setSubmitting(true);
    try {
      const res = await apiFetch<{ order: Order }>("/orders", {
        method: "POST",
        body: JSON.stringify({
          tableId: selectedTableId || undefined,
          notes: notes.trim() || undefined,
          items: cart.map((item) => ({
            productId: item.product.id,
            quantity: item.quantity,
          })),
        }),
      });
      setCart([]);
      setNotes("");
      setSelectedTableId("");
      setScanFeedback(null);
      setSuccessMsg(`Pedido #${res.order.orderNumber} enviado (${formatCLP(res.order.total)})`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al crear pedido");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-[1400px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-8 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-zinc-900 tracking-tight">Terminal POS</h2>
            <p className="text-sm text-zinc-500">Interfaz táctil y lectura directa con pistola de código de barras.</p>
          </div>
          <div className="relative w-full md:w-64">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              maxLength={60}
              placeholder="Filtrar por nombre o SKU..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-11 rounded-lg border border-zinc-300 bg-white pl-10 pr-3 text-sm focus:border-zinc-900 focus:outline-none"
            />
          </div>
        </div>

        {/* Barra dedicada de pistola lectora de código de barras */}
        <div className="bg-white border border-zinc-200 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center gap-3 shadow-xs">
          <div className="relative flex-1">
            <ScanBarcode className="w-5 h-5 text-zinc-700 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              ref={barcodeRef}
              type="text"
              autoFocus
              maxLength={40}
              value={barcodeInput}
              onChange={(e) => setBarcodeInput(e.target.value)}
              onKeyDown={handleBarcodeKeyDown}
              placeholder="Escanear código de barras (pistola USB) o escribir EAN y presionar Enter — ej. 7801610001011"
              className="w-full h-12 rounded-lg bg-zinc-50 border border-zinc-300 pl-11 pr-4 text-sm font-mono focus:bg-white focus:border-zinc-900 focus:outline-none"
            />
          </div>
          {scanFeedback && (
            <span
              className={`text-xs font-medium px-3 py-2 rounded-lg border shrink-0 ${
                scanFeedback.ok
                  ? "bg-emerald-50 text-emerald-900 border-emerald-200"
                  : "bg-red-50 text-red-800 border-red-200"
              }`}
            >
              {scanFeedback.text}
            </span>
          )}
        </div>

        {!shift && (
          <div className="flex items-center justify-between gap-3 bg-amber-50 border border-amber-200 text-amber-950 rounded-xl px-4 py-3 text-sm">
            <span className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              Jornada cerrada. Abre una caja antes de emitir comandas.
            </span>
            <Link to="/shifts" className="font-semibold underline whitespace-nowrap">
              Abrir caja
            </Link>
          </div>
        )}

        {/* Categorías táctiles */}
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setSelectedCategory("ALL")}
            className={`h-11 px-4 rounded-lg text-sm font-medium border transition-colors cursor-pointer ${
              selectedCategory === "ALL"
                ? "bg-zinc-900 text-white border-zinc-900"
                : "bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50"
            }`}
          >
            Todos ({products.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`h-11 px-4 rounded-lg text-sm font-medium border transition-colors cursor-pointer ${
                selectedCategory === cat.id
                  ? "bg-zinc-900 text-white border-zinc-900"
                  : "bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Grilla táctil de productos */}
        {visibleProducts.length === 0 ? (
          <div className="bg-white border border-zinc-200 rounded-xl p-10 text-center text-sm text-zinc-500">
            No hay productos disponibles con ese filtro.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
            {visibleProducts.map((product) => {
              const qtyInCart = cartQtyMap.get(product.id) || 0;
              return (
                <button
                  key={product.id}
                  onClick={() => addToCart(product)}
                  className={`relative text-left bg-white rounded-xl p-4 transition-all flex flex-col justify-between min-h-[132px] cursor-pointer active:scale-[0.98] ${
                    qtyInCart > 0
                      ? "border-2 border-zinc-900 shadow-sm"
                      : "border border-zinc-200 hover:border-zinc-400 hover:shadow-sm"
                  }`}
                >
                  {qtyInCart > 0 && (
                    <span className="absolute top-2.5 right-2.5 min-w-6 h-6 px-1.5 rounded-full bg-zinc-900 text-white text-xs font-bold flex items-center justify-center tabular-nums">
                      {qtyInCart}
                    </span>
                  )}

                  <div>
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          product.requiresKitchen ? "bg-amber-500" : "bg-emerald-600"
                        }`}
                      />
                      {product.requiresKitchen ? "Cocina" : "Directo"}
                    </span>
                    <p className="mt-1.5 font-semibold text-zinc-900 text-sm leading-snug pr-6">
                      {product.name}
                    </p>
                  </div>

                  <div className="mt-3 pt-2 border-t border-zinc-100 flex items-end justify-between gap-2">
                    <p className="text-base font-bold text-zinc-900 tabular-nums">
                      {formatCLP(product.price)}
                    </p>
                    {product.barcode && (
                      <span className="text-[10px] font-mono text-zinc-400 truncate max-w-[92px]">
                        {product.barcode}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Panel derecho: Ticket táctil */}
      <div className="lg:col-span-4 bg-white border border-zinc-200 rounded-xl p-5 flex flex-col justify-between h-fit lg:sticky lg:top-6 shadow-xs">
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-zinc-200 pb-3.5">
            <h3 className="font-semibold text-zinc-900 flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-zinc-700" />
              Comanda en curso
            </h3>
            <span className="text-xs font-medium px-2 py-0.5 rounded bg-zinc-100 text-zinc-700 tabular-nums">
              {cart.reduce((s, i) => s + i.quantity, 0)} uds
            </span>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-600 mb-1.5">Destino</label>
            <select
              value={selectedTableId}
              onChange={(e) => setSelectedTableId(e.target.value)}
              className="w-full h-11 rounded-lg border border-zinc-300 px-3 text-sm bg-white focus:border-zinc-900 focus:outline-none"
            >
              <option value="">Retiro en barra / Venta rápida</option>
              {tables.map((t) => (
                <option key={t.id} value={t.id}>
                  Mesa {t.code || `#${t.number}`} ({t.status === "AVAILABLE" ? "Disponible" : t.status === "OCCUPIED" ? "Ocupada" : "Reservada"})
                </option>
              ))}
            </select>
          </div>

          {cart.length === 0 ? (
            <p className="py-10 text-center text-sm text-zinc-400">
              Toca un producto o escanea un código de barras.
            </p>
          ) : (
            <ul className="divide-y divide-zinc-100 max-h-80 overflow-y-auto">
              {cart.map(({ product, quantity }) => (
                <li key={product.id} className="py-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-zinc-900 truncate">{product.name}</p>
                    <p className="text-xs text-zinc-500 tabular-nums">
                      {formatCLP(product.price)} c/u ·{" "}
                      <span className="font-semibold text-zinc-800">
                        {formatCLP(product.price * quantity)}
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => updateQty(product.id, -1)}
                      className="w-9 h-9 flex items-center justify-center rounded-lg border border-zinc-300 hover:bg-zinc-100 cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="w-7 text-center text-sm font-semibold tabular-nums">
                      {quantity}
                    </span>
                    <button
                      onClick={() => updateQty(product.id, 1)}
                      className="w-9 h-9 flex items-center justify-center rounded-lg border border-zinc-300 hover:bg-zinc-100 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => updateQty(product.id, -quantity)}
                      className="w-9 h-9 flex items-center justify-center rounded-lg text-zinc-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div>
            <label className="block text-xs font-medium text-zinc-600 mb-1.5">
              Observaciones (opcional)
            </label>
            <input
              type="text"
              maxLength={250}
              placeholder="Ej. Sin cebolla, punto medio..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full h-11 rounded-lg border border-zinc-300 px-3 text-sm focus:border-zinc-900 focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-dashed border-zinc-300 space-y-3">
          {error && (
            <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}
          {successMsg && (
            <p className="text-xs text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {successMsg}
            </p>
          )}

          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-zinc-600">Total a pagar</span>
            <span className="text-2xl font-bold text-zinc-950 tabular-nums">{formatCLP(total)}</span>
          </div>

          <button
            onClick={handleSubmitOrder}
            disabled={cart.length === 0 || submitting || !shift}
            className="w-full h-12 rounded-xl bg-zinc-950 hover:bg-zinc-800 disabled:opacity-40 text-white font-semibold text-sm transition-colors cursor-pointer"
          >
            {submitting ? "Enviando comanda..." : "Confirmar y enviar pedido"}
          </button>
        </div>
      </div>
    </div>
  );
}
