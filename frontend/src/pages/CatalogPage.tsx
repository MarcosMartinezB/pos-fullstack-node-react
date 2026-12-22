import { useEffect, useState } from "react";
import type { SyntheticEvent } from "react";
import { Pencil, Plus, X } from "lucide-react";
import { apiFetch } from "../lib/api";
import { formatCLP } from "../lib/format";
import type { Category, Product, ProductType } from "../types";

const TYPE_LABELS: Record<ProductType, string> = {
  ELABORACION_PROPIA: "Cocina (Elaboración)",
  TERMINADO: "Terminado (Barra)",
  TICKET_ACTIVIDAD: "Ticket / Actividad",
};

export function CatalogPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [catName, setCatName] = useState("");
  const [prodName, setProdName] = useState("");
  const [prodBarcode, setProdBarcode] = useState("");
  const [prodPrice, setProdPrice] = useState("");
  const [prodCategoryId, setProdCategoryId] = useState("");
  const [prodType, setProdType] = useState<ProductType>("ELABORACION_PROPIA");
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editName, setEditName] = useState("");
  const [editBarcode, setEditBarcode] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editCategoryId, setEditCategoryId] = useState("");
  const [editType, setEditType] = useState<ProductType>("ELABORACION_PROPIA");
  const [error, setError] = useState<string | null>(null);

  async function loadData() {
    const [catRes, prodRes] = await Promise.all([
      apiFetch<{ categories: Category[] }>("/categories?includeInactive=true"),
      apiFetch<{ products: Product[] }>("/products"),
    ]);
    setCategories(catRes.categories);
    setProducts(prodRes.products);
    if (!prodCategoryId && catRes.categories.length > 0) {
      setProdCategoryId(catRes.categories[0].id);
    }
  }

  useEffect(() => {
    loadData().catch((err) => setError(err.message));
  }, []);

  async function handleCreateCategory(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch("/categories", {
        method: "POST",
        body: JSON.stringify({ name: catName }),
      });
      setCatName("");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al crear categoría");
    }
  }

  async function handleToggleCategory(cat: Category) {
    setError(null);
    try {
      await apiFetch(`/categories/${cat.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !cat.isActive }),
      });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al actualizar categoría");
    }
  }

  async function handleRenameCategory(cat: Category) {
    const nextName = window.prompt("Nuevo nombre para la categoría:", cat.name);
    if (!nextName || nextName.trim() === cat.name) return;
    setError(null);
    try {
      await apiFetch(`/categories/${cat.id}`, {
        method: "PATCH",
        body: JSON.stringify({ name: nextName.trim() }),
      });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al renombrar categoría");
    }
  }

  async function handleCreateProduct(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch("/products", {
        method: "POST",
        body: JSON.stringify({
          name: prodName,
          barcode: prodBarcode.trim() || undefined,
          price: Number(prodPrice),
          categoryId: prodCategoryId,
          productType: prodType,
          requiresKitchen: prodType === "ELABORACION_PROPIA",
        }),
      });
      setProdName("");
      setProdBarcode("");
      setProdPrice("");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al crear producto");
    }
  }

  function startEditProduct(p: Product) {
    setEditingProduct(p);
    setEditName(p.name);
    setEditBarcode(p.barcode || "");
    setEditPrice(String(p.price));
    setEditCategoryId(p.categoryId);
    setEditType(p.productType || (p.requiresKitchen ? "ELABORACION_PROPIA" : "TERMINADO"));
  }

  async function handleSaveEdit(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editingProduct) return;
    setError(null);
    try {
      await apiFetch(`/products/${editingProduct.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          name: editName,
          barcode: editBarcode.trim(),
          price: Number(editPrice),
          categoryId: editCategoryId,
          productType: editType,
          requiresKitchen: editType === "ELABORACION_PROPIA",
        }),
      });
      setEditingProduct(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al actualizar producto");
    }
  }

  async function toggleAvailable(product: Product) {
    await apiFetch(`/products/${product.id}`, {
      method: "PATCH",
      body: JSON.stringify({ isAvailable: !product.isAvailable }),
    });
    await loadData();
  }

  return (
    <div className="max-w-6xl space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-zinc-900 tracking-tight">Mantenedor de Catálogo</h2>
        <p className="text-sm text-zinc-500">
          Gestión completa de categorías, productos, códigos de barras EAN/SKU y disponibilidad.
        </p>
      </div>

      {error && (
        <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-2.5">
          {error}
        </p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Mantenedor Categorías */}
        <div className="lg:col-span-5 bg-white border border-zinc-200 rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-semibold text-zinc-900">Categorías</h3>
          <form onSubmit={handleCreateCategory} className="flex gap-2">
            <input
              type="text"
              required
              maxLength={40}
              placeholder="Nueva categoría..."
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              className="flex-1 h-10 rounded-lg border border-zinc-300 px-3 text-sm focus:border-zinc-900 focus:outline-none"
            />
            <button
              type="submit"
              className="h-10 inline-flex items-center gap-1.5 rounded-lg bg-zinc-950 hover:bg-zinc-800 text-white px-4 text-sm font-medium cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Crear
            </button>
          </form>

          <div className="divide-y divide-zinc-100">
            {categories.map((cat) => (
              <div key={cat.id} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                <span className={`font-medium truncate ${cat.isActive ? "text-zinc-900" : "text-zinc-400 line-through"}`}>
                  {cat.name}
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => handleRenameCategory(cat)}
                    className="p-1.5 rounded-md border border-zinc-200 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-50 cursor-pointer"
                    title="Renombrar"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleToggleCategory(cat)}
                    className={`text-xs font-medium px-2.5 py-1 rounded-md border cursor-pointer ${
                      cat.isActive
                        ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                        : "bg-zinc-100 text-zinc-500 border-zinc-200"
                    }`}
                  >
                    {cat.isActive ? "Activa" : "Inactiva"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Nuevo Producto */}
        <form onSubmit={handleCreateProduct} className="lg:col-span-7 bg-white border border-zinc-200 rounded-xl p-5 space-y-3.5 h-fit">
          <h3 className="text-sm font-semibold text-zinc-900">Nuevo producto</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              maxLength={60}
              placeholder="Nombre del producto"
              value={prodName}
              onChange={(e) => setProdName(e.target.value)}
              className="sm:col-span-2 h-10 rounded-lg border border-zinc-300 px-3 text-sm focus:border-zinc-900 focus:outline-none"
            />
            <input
              type="text"
              maxLength={40}
              placeholder="Código de barras / SKU (opcional)"
              value={prodBarcode}
              onChange={(e) => setProdBarcode(e.target.value)}
              className="h-10 rounded-lg border border-zinc-300 px-3 text-sm font-mono focus:border-zinc-900 focus:outline-none"
            />
            <input
              type="number"
              required
              min={1}
              max={10000000}
              placeholder="Precio CLP (ej. 3500)"
              value={prodPrice}
              onChange={(e) => setProdPrice(e.target.value)}
              className="h-10 rounded-lg border border-zinc-300 px-3 text-sm focus:border-zinc-900 focus:outline-none"
            />
            <select
              value={prodCategoryId}
              onChange={(e) => setProdCategoryId(e.target.value)}
              className="h-10 rounded-lg border border-zinc-300 px-3 text-sm bg-white focus:border-zinc-900 focus:outline-none"
            >
              {categories.filter((c) => c.isActive).map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
            <select
              value={prodType}
              onChange={(e) => setProdType(e.target.value as ProductType)}
              className="h-10 rounded-lg border border-zinc-300 px-3 text-sm bg-white focus:border-zinc-900 focus:outline-none"
            >
              {(Object.keys(TYPE_LABELS) as ProductType[]).map((t) => (
                <option key={t} value={t}>
                  {TYPE_LABELS[t]}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end pt-1">
            <button
              type="submit"
              className="h-10 inline-flex items-center gap-1.5 rounded-lg bg-zinc-950 hover:bg-zinc-800 text-white px-5 text-sm font-medium cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Guardar producto
            </button>
          </div>
        </form>
      </div>

      {/* Tabla de Productos */}
      <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-zinc-50 border-b border-zinc-200 text-xs uppercase text-zinc-500">
            <tr>
              <th className="px-4 py-3 font-medium">Producto</th>
              <th className="px-4 py-3 font-medium">Código de barras</th>
              <th className="px-4 py-3 font-medium">Categoría</th>
              <th className="px-4 py-3 font-medium">Tipo</th>
              <th className="px-4 py-3 font-medium">Precio</th>
              <th className="px-4 py-3 font-medium text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {products.map((p) => (
              <tr key={p.id} className="hover:bg-zinc-50">
                <td className="px-4 py-3 font-medium text-zinc-900">{p.name}</td>
                <td className="px-4 py-3 text-xs font-mono text-zinc-500">{p.barcode || "—"}</td>
                <td className="px-4 py-3 text-zinc-600">{p.category?.name}</td>
                <td className="px-4 py-3 text-xs text-zinc-500">
                  {p.productType ? TYPE_LABELS[p.productType] : p.requiresKitchen ? "Cocina" : "Directo"}
                </td>
                <td className="px-4 py-3 font-semibold text-zinc-900 tabular-nums">{formatCLP(p.price)}</td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex items-center gap-2">
                    <button
                      onClick={() => startEditProduct(p)}
                      className="inline-flex items-center gap-1 rounded-md border border-zinc-200 px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-100 cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                      Editar
                    </button>
                    <button
                      onClick={() => toggleAvailable(p)}
                      className={`text-xs font-medium px-2.5 py-1 rounded-md border cursor-pointer ${
                        p.isAvailable
                          ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                          : "bg-zinc-100 text-zinc-500 border-zinc-200"
                      }`}
                    >
                      {p.isAvailable ? "Disponible" : "Agotado"}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal de edición de producto */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleSaveEdit}
            className="w-full max-w-md bg-white border border-zinc-200 rounded-2xl p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
              <h3 className="text-base font-semibold text-zinc-900">Editar producto</h3>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="text-zinc-400 hover:text-zinc-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-zinc-600 mb-1">Nombre</label>
                <input
                  type="text"
                  required
                  maxLength={60}
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full h-10 rounded-lg border border-zinc-300 px-3 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-600 mb-1">Código de barras</label>
                  <input
                    type="text"
                    maxLength={40}
                    value={editBarcode}
                    onChange={(e) => setEditBarcode(e.target.value)}
                    className="w-full h-10 rounded-lg border border-zinc-300 px-3 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 mb-1">Precio CLP</label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={10000000}
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                    className="w-full h-10 rounded-lg border border-zinc-300 px-3 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-600 mb-1">Categoría</label>
                  <select
                    value={editCategoryId}
                    onChange={(e) => setEditCategoryId(e.target.value)}
                    className="w-full h-10 rounded-lg border border-zinc-300 px-3 text-sm bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 mb-1">Tipo</label>
                  <select
                    value={editType}
                    onChange={(e) => setEditType(e.target.value as ProductType)}
                    className="w-full h-10 rounded-lg border border-zinc-300 px-3 text-sm bg-white"
                  >
                    {(Object.keys(TYPE_LABELS) as ProductType[]).map((t) => (
                      <option key={t} value={t}>
                        {TYPE_LABELS[t]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="h-10 rounded-lg border border-zinc-300 px-4 text-sm font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="h-10 rounded-lg bg-zinc-950 hover:bg-zinc-800 text-white px-5 text-sm font-medium cursor-pointer"
              >
                Guardar cambios
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
