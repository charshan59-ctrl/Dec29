import { ResponsiveDialog } from '../components/ui/ResponsiveDialog';
import React, { useMemo, useState } from 'react';
import { Plus, Search, Edit2, Power, AlertTriangle } from 'lucide-react';
import { useERP } from '../context/ERPContext';
import type { DiscountType, Product, ProductCategory } from '../types/erp';
import { formatLKR, resolveEffectivePrice } from '../utils/accounting';
import { getTodayColombo } from '../services/erpService';

const CATEGORIES: ('All' | ProductCategory)[] = ['All', 'Bread', 'Buns', 'Cakes', 'Rolls & Pastries', 'Sweet Items'];

export const ProductsPage: React.FC = () => {
  const { state, upsertProduct, toggleProductActive } = useERP();
  const [search, setSearch] = useState('');
  const [cat, setCat] = useState<'All' | ProductCategory>('All');
  const [editing, setEditing] = useState<Partial<Product> | null>(null);
  const today = getTodayColombo();

  const filtered = useMemo(() => {
    return state.products.filter((p) => {
      const matchCat = cat === 'All' || p.category === cat;
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q || p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q) || p.nameSi.includes(q);
      return matchCat && matchSearch;
    });
  }, [state.products, search, cat]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.name || !editing.code) return;
    upsertProduct({
      id: editing.id,
      code: editing.code.trim(),
      name: editing.name.trim(),
      nameSi: editing.nameSi?.trim() || editing.name.trim(),
      category: (editing.category as ProductCategory) || 'Bread',
      productionCost: Number(editing.productionCost) || 0,
      sellingPrice: Number(editing.sellingPrice) || 0,
      retailPrice: editing.retailPrice ? Number(editing.retailPrice) : undefined,
      unit: editing.unit?.trim() || 'Unit',
      stock: Number(editing.stock) || 0,
      image: editing.image || '/assets/products/bread-white.webp',
      active: editing.active ?? true,
      defaultDiscountType: editing.defaultDiscountType,
      defaultDiscountValue: editing.defaultDiscountValue ? Number(editing.defaultDiscountValue) : 0,
    });
    setEditing(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-[#4A2C20] dark:text-white">Product Catalog ({state.products.length})</h2>
          <p className="text-xs text-stone-500">Manual production costs are preserved historically on every existing invoice.</p>
        </div>
        <button
          onClick={() =>
            setEditing({
              code: `NEW-${Math.floor(100 + Math.random() * 899)}`,
              category: 'Buns',
              productionCost: 50,
              sellingPrice: 80,
              retailPrice: 100,
              unit: 'Unit',
              stock: 0,
              image: '/assets/products/fish-bun.webp',
              active: true,
            })
          }
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#4A2C20] px-4 py-2.5 text-sm font-bold text-white shadow hover:bg-[#341E15]"
        >
          <Plus className="h-4 w-4" /> Add Product
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#4A2C20]/8 bg-white p-4 shadow-card dark:bg-[#241D1A] dark:border-white/10 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, Sinhala name, or code..."
            className="w-full rounded-xl border border-stone-200 bg-[#F8F4ED]/60 py-2 pl-9 pr-3 text-sm focus:border-[#C89545] focus:outline-none dark:bg-white/5 dark:border-white/10"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => setCat(c)} aria-pressed={cat === c}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                cat === c
                  ? 'bg-[#C89545] text-white'
                  : 'bg-[#F8F4ED] text-[#4A2C20] hover:bg-[#EDE5D8] dark:bg-white/10 dark:text-stone-200'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Product Cards Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {filtered.map((p) => {
          const price = resolveEffectivePrice(p, state.discountRules, today);
          return (
            <div
              key={p.id}
              className={`product-card overflow-hidden rounded-2xl border bg-white shadow-card transition hover:shadow-elevated dark:bg-[#241D1A] ${
                p.active ? 'border-[#4A2C20]/10 dark:border-white/10' : 'border-stone-300 opacity-65'
              }`}
            >
              <div className="product-media relative aspect-[4/3] bg-[#F8F4ED]">
                <img src={p.image} alt={p.name} loading="lazy" decoding="async" className="h-full w-full object-cover" />
                <span className="absolute left-2.5 top-2.5 rounded-lg bg-[#4A2C20]/85 px-2 py-0.5 text-[10px] font-bold text-white">
                  {p.code}
                </span>
                {price.unitDiscountAmount > 0 && (
                  <span className="absolute right-2.5 top-2.5 rounded-lg bg-[#16845B] px-2 py-0.5 text-[10px] font-bold text-white">
                    -{formatLKR(price.unitDiscountAmount)} Promo
                  </span>
                )}
              </div>
              <div className="p-3.5 space-y-2">
                <div>
                  <div className="font-extrabold text-[#4A2C20] dark:text-white leading-tight">{p.name}</div>
                  <div className="text-xs text-stone-500">{p.nameSi} • {p.category}</div>
                </div>
                <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#F8F4ED]/70 p-2 text-xs dark:bg-white/5">
                  <div>
                    <div className="text-[10px] text-stone-500">Manual Cost</div>
                    <div className="font-bold">{formatLKR(p.productionCost)}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-stone-500">Effective Sell</div>
                    <div className="font-extrabold text-[#16845B]">{formatLKR(price.effectivePrice)}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-stone-500">Standard Sell</div>
                    <div className="font-semibold">{formatLKR(p.sellingPrice)}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-stone-500">Bakery Stock</div>
                    <div className="font-extrabold">{p.stock} {p.unit}</div>
                  </div>
                </div>
                {price.belowCostWarning && (
                  <div className="flex items-center gap-1 rounded-lg bg-[#C83C3C]/10 px-2 py-1 text-[10px] font-bold text-[#C83C3C]">
                    <AlertTriangle className="h-3.5 w-3.5" /> Effective price below cost!
                  </div>
                )}
                <div className="flex items-center justify-between pt-1">
                  <button
                    onClick={() => setEditing(p)}
                    className="flex items-center gap-1 rounded-lg bg-[#F8F4ED] px-3 py-1.5 text-xs font-bold text-[#4A2C20] hover:bg-[#EDE5D8] dark:bg-white/10 dark:text-white"
                  >
                    <Edit2 className="h-3.5 w-3.5" /> Edit
                  </button>
                  <button
                    onClick={() => toggleProductActive(p.id)}
                    className={`flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold ${
                      p.active ? 'bg-[#16845B]/10 text-[#16845B]' : 'bg-stone-200 text-stone-600'
                    }`}
                  >
                    <Power className="h-3.5 w-3.5" /> {p.active ? 'Active' : 'Inactive'}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add/Edit Modal */}
      {editing && (
        <ResponsiveDialog label="Product editor" onClose={() => setEditing(null)}>
          <form
            onSubmit={handleSave}
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl dark:bg-[#241D1A] space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <h3 className="text-lg font-extrabold text-[#4A2C20] dark:text-white">
              {editing.id ? 'Edit Product' : 'Add New Product'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <label className="block">
                <span className="text-xs font-semibold text-stone-500">Product Code *</span>
                <input
                  required
                  value={editing.code || ''}
                  onChange={(e) => setEditing({ ...editing, code: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2 dark:bg-white/5 dark:border-white/10"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-stone-500">Category</span>
                <select
                  value={editing.category || 'Bread'}
                  onChange={(e) => setEditing({ ...editing, category: e.target.value as ProductCategory })}
                  className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2 dark:bg-[#2E2521] dark:border-white/10"
                >
                  {CATEGORIES.filter((x) => x !== 'All').map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label className="block sm:col-span-2">
                <span className="text-xs font-semibold text-stone-500">Product Name (English) *</span>
                <input
                  required
                  value={editing.name || ''}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2 dark:bg-white/5 dark:border-white/10"
                />
              </label>
              <label className="block sm:col-span-2">
                <span className="text-xs font-semibold text-stone-500">Product Name (Sinhala)</span>
                <input
                  value={editing.nameSi || ''}
                  onChange={(e) => setEditing({ ...editing, nameSi: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2 dark:bg-white/5 dark:border-white/10"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-stone-500">Manual Production Cost (LKR) *</span>
                <input
                  required
                  type="number"
                  min={0}
                  step="0.01"
                  value={editing.productionCost ?? 0}
                  onChange={(e) => setEditing({ ...editing, productionCost: Number(e.target.value) })}
                  className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2 font-bold dark:bg-white/5 dark:border-white/10"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-stone-500">Standard Selling Price (LKR) *</span>
                <input
                  required
                  type="number"
                  min={0}
                  step="0.01"
                  value={editing.sellingPrice ?? 0}
                  onChange={(e) => setEditing({ ...editing, sellingPrice: Number(e.target.value) })}
                  className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2 font-bold dark:bg-white/5 dark:border-white/10"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-stone-500">Retail Price (Optional)</span>
                <input
                  type="number"
                  min={0}
                  value={editing.retailPrice ?? ''}
                  onChange={(e) => setEditing({ ...editing, retailPrice: e.target.value ? Number(e.target.value) : undefined })}
                  className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2 dark:bg-white/5 dark:border-white/10"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-stone-500">Available Stock</span>
                <input
                  type="number"
                  min={0}
                  value={editing.stock ?? 0}
                  onChange={(e) => setEditing({ ...editing, stock: Number(e.target.value) })}
                  className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2 dark:bg-white/5 dark:border-white/10"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-stone-500">Unit</span>
                <input
                  value={editing.unit || 'Unit'}
                  onChange={(e) => setEditing({ ...editing, unit: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2 dark:bg-white/5 dark:border-white/10"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-stone-500">Default Discount (LKR / %)</span>
                <div className="mt-1 flex gap-1.5">
                  <select
                    value={editing.defaultDiscountType || 'fixed'}
                    onChange={(e) => setEditing({ ...editing, defaultDiscountType: e.target.value as DiscountType })}
                    className="rounded-xl border border-stone-200 px-2 py-2 text-xs dark:bg-[#2E2521] dark:border-white/10"
                  >
                    <option value="fixed">LKR</option>
                    <option value="percentage">%</option>
                  </select>
                  <input
                    type="number"
                    min={0}
                    value={editing.defaultDiscountValue ?? 0}
                    onChange={(e) => setEditing({ ...editing, defaultDiscountValue: Number(e.target.value) })}
                    className="w-full rounded-xl border border-stone-200 px-3 py-2 dark:bg-white/5 dark:border-white/10"
                  />
                </div>
              </label>
            </div>
            {(editing.sellingPrice || 0) < (editing.productionCost || 0) && (
              <div className="flex items-center gap-2 rounded-xl bg-[#C83C3C]/10 p-2.5 text-xs font-bold text-[#C83C3C]">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                Warning: Selling price is below manual production cost.
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-xl border border-stone-300 px-4 py-2 text-sm font-semibold hover:bg-stone-50 dark:border-white/15"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#4A2C20] px-5 py-2 text-sm font-bold text-white hover:bg-[#341E15]"
              >
                Save Product
              </button>
            </div>
          </form>
        </ResponsiveDialog>
      )}
    </div>
  );
};
