import { Link } from 'react-router-dom';
import React, { useMemo, useRef, useState } from 'react';
import { Receipt, Search, Plus, Minus, Printer, Trash2, AlertTriangle } from 'lucide-react';
import { useERP } from '../context/ERPContext';
import type { PaymentMethod } from '../types/erp';
import { formatLKR, resolveEffectivePrice, roundCurrency } from '../utils/accounting';
import { ProductImage } from '../components/ui/ProductImage';
import { getTodayColombo } from '../services/erpService';

export const BillingPage: React.FC = () => {
  const { state, createDelivery, openPrint, notify } = useERP();
  const [distributorId, setDistributorId] = useState(
    () =>
      (state.distributors.find((d) => state.shops.some((s) => s.distributorId === d.id)) || state.distributors[0])?.id || ''
  );
  const [shopId, setShopId] = useState(
    () => state.shops.find((s) => s.distributorId === distributorId)?.id || ''
  );
  const [date, setDate] = useState(getTodayColombo());
  const [search, setSearch] = useState('');
  const checkoutRef = useRef<HTMLDivElement>(null);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [amountPaid, setAmountPaid] = useState<number>(0);

  const distShops = state.shops.filter((s) => s.distributorId === distributorId);
  const vanStock = state.inventoryBuckets.distributorStock[distributorId] || {};

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.products.filter(
      (p) =>
        p.active &&
        (!q || p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q) || p.nameSi.includes(q))
    );
  }, [state.products, search]);

  const cartSummary = useMemo(() => {
    let gross = 0;
    let discount = 0;
    const rows = Object.entries(cart)
      .filter(([, q]) => q > 0)
      .map(([pid, qty]) => {
        const p = state.products.find((x) => x.id === pid)!;
        const price = resolveEffectivePrice(p, state.discountRules, date, shopId);
        const lineGross = price.standardPrice * qty;
        const lineDisc = price.unitDiscountAmount * qty;
        gross += lineGross;
        discount += lineDisc;
        return { p, qty, price, lineNet: lineGross - lineDisc };
      });
    const net = roundCurrency(gross - discount);
    return { rows, gross: roundCurrency(gross), discount: roundCurrency(discount), net };
  }, [cart, state.products, state.discountRules, date, shopId]);

  const updateCart = (pid: string, nextQty: number) => {
    const avail = vanStock[pid] || 0;
    if (nextQty > avail) {
      notify(`Max available van stock is ${avail}.`, 'warning');
      return;
    }
    setCart((prev) => ({ ...prev, [pid]: Math.max(0, nextQty) }));
  };

  const handleCheckout = () => {
    const items = Object.entries(cart)
      .filter(([, q]) => q > 0)
      .map(([productId, quantity]) => ({ productId, quantity }));
    const res = createDelivery({
      distributorId,
      shopId,
      date,
      items,
      paymentMethod,
      amountPaid: paymentMethod === 'partial' ? amountPaid : paymentMethod === 'credit' ? 0 : cartSummary.net,
    });
    if (!res.ok) {
      notify(res.error || 'Invoice failed.', 'error');
      return;
    }
    setCart({});
    setAmountPaid(0);
    if (res.invoice) openPrint({ type: 'invoice', data: res.invoice });
  };

  return (
    <div className="billing-layout grid grid-cols-1 gap-5 xl:grid-cols-3">
      {/* Left: Fast mobile-friendly product grid */}
      <div className="xl:col-span-2 space-y-4">
        <div className="billing-filters flex flex-wrap gap-2 rounded-2xl border border-[#4A2C20]/10 bg-white p-3.5 shadow-card dark:bg-[#241D1A] dark:border-white/10">
          <select
            value={distributorId}
            onChange={(e) => {
              const next = e.target.value;
              setDistributorId(next);
              const firstShop = state.shops.find((s) => s.distributorId === next);
              setShopId(firstShop?.id || '');
              setCart({});
            }}
            className="rounded-xl border border-stone-200 px-3 py-2 text-xs font-bold dark:bg-[#2E2521] dark:border-white/10"
          >
            {state.distributors.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
          <select
            value={shopId}
            onChange={(e) => setShopId(e.target.value)}
            className="flex-1 min-w-[160px] rounded-xl border border-stone-200 px-3 py-2 text-xs font-bold dark:bg-[#2E2521] dark:border-white/10"
          >
            {distShops.length === 0 && <option value="">No shops for this distributor</option>}
            {distShops.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} (Due: {formatLKR(s.outstandingBalance)})
              </option>
            ))}
          </select>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded-xl border border-stone-200 px-3 py-2 text-xs dark:bg-white/5 dark:border-white/10"
          />
          <div className="relative w-full">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Quick search bakery items..."
              className="w-full rounded-xl border border-stone-200 bg-[#F8F4ED]/60 py-2 pl-9 pr-3 text-sm focus:outline-none dark:bg-white/5 dark:border-white/10"
            />
          </div>
        </div>

        {!Object.values(vanStock).some((q) => q > 0) && (
          <Link to="/loading" className="flex items-center gap-2 rounded-xl bg-[#C89545]/15 p-3.5 text-sm font-bold text-[#8C621F] dark:text-[#DFB66E]">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            {state.settings.language === 'si' ? 'වාහනයේ බඩු නැත. මුලින්ම බඩු පටවන්න.' : 'This van is empty. Load stock first.'}
          </Link>
        )}

        <div id="billing-products" className="billing-products grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {filteredProducts.map((p) => {
            const avail = vanStock[p.id] || 0;
            const qty = cart[p.id] || 0;
            const price = resolveEffectivePrice(p, state.discountRules, date, shopId);
            return (
              <div
                key={p.id}
                className={`overflow-hidden rounded-2xl border bg-white shadow-card dark:bg-[#241D1A] transition ${
                  qty > 0 ? 'border-[#C89545] ring-2 ring-[#C89545]/30' : 'border-[#4A2C20]/8 dark:border-white/10'
                } ${avail === 0 ? 'opacity-50' : ''}`}
              >
                <div className="relative aspect-square bg-[#F8F4ED]">
                  <ProductImage src={p.image} alt={p.name} className="h-full w-full" />
                  <span className={`absolute right-1.5 top-1.5 rounded-md px-1.5 py-0.5 text-[10px] font-bold text-white ${avail > 0 ? 'bg-[#4A2C20]/85' : 'bg-[#C83C3C]'}`}>
                    Van: {avail}
                  </span>
                  {price.unitDiscountAmount > 0 && (
                    <span className="absolute left-1.5 top-1.5 rounded-md bg-[#16845B] px-1.5 py-0.5 text-[10px] font-bold text-white">
                      -{formatLKR(price.unitDiscountAmount)}
                    </span>
                  )}
                </div>
                <div className="p-2.5 space-y-1.5">
                  <div className="text-xs font-extrabold break-words">{p.name}</div>
                  <div className="flex flex-wrap items-baseline gap-1.5">
                    <span className="text-sm font-extrabold text-[#16845B]">{formatLKR(price.effectivePrice)}</span>
                    {price.unitDiscountAmount > 0 && (
                      <span className="text-[10px] text-stone-400 line-through">{formatLKR(price.standardPrice)}</span>
                    )}
                  </div>
                  <div className="quantity-stepper">
                    <button
                      aria-label={`Decrease ${p.name} quantity`}
                      onClick={() => updateCart(p.id, qty - 1)}
                      disabled={qty === 0}
                      className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F8F4ED] text-[#4A2C20] disabled:opacity-30 dark:bg-white/10 dark:text-white"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <input
                      aria-label={`${p.name} quantity`}
                      inputMode="numeric"
                      type="number"
                      min={0}
                      max={avail}
                      value={qty || ''}
                      placeholder="0"
                      onChange={(e) => updateCart(p.id, Number(e.target.value))}
                      className="w-12 rounded-lg border border-stone-200 py-1 text-center text-xs font-extrabold dark:bg-white/5 dark:border-white/10"
                    />
                    <button
                      aria-label={`Increase ${p.name} quantity`}
                      onClick={() => updateCart(p.id, qty + 1)}
                      disabled={avail === 0}
                      className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#4A2C20] text-white disabled:opacity-30"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {cartSummary.rows.length > 0 && (
        <button type="button" className="mobile-cart-bar no-print xl:hidden" onClick={() => {
          checkoutRef.current?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
          checkoutRef.current?.focus({ preventScroll: true });
        }}>
          <span>View invoice · {cartSummary.rows.length} {cartSummary.rows.length === 1 ? 'item' : 'items'}</span>
          <strong>{formatLKR(cartSummary.net)}</strong>
        </button>
      )}
      {/* Right: Cart & Checkout */}
      <div className="space-y-4">
        <div ref={checkoutRef} id="billing-checkout" tabIndex={-1} className="rounded-2xl border border-[#4A2C20]/10 bg-white p-5 shadow-card dark:bg-[#241D1A] dark:border-white/10 space-y-4 xl:sticky xl:top-20">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-extrabold text-[#4A2C20] dark:text-white">
              <Receipt className="h-5 w-5 text-[#C89545]" />
              Delivery Invoice
            </div>
            {cartSummary.rows.length > 0 && (
              <button onClick={() => setCart({})} className="text-xs font-semibold text-[#C83C3C] flex items-center gap-1">
                <Trash2 className="h-3.5 w-3.5" /> Clear
              </button>
            )}
          </div>

          <div className="max-h-56 overflow-y-auto divide-y divide-stone-100 dark:divide-white/5">
            {cartSummary.rows.length === 0 ? (
              <div className="py-8 text-center text-xs text-stone-400">Tap products to add to invoice</div>
            ) : (
              cartSummary.rows.map((r) => (
                <div key={r.p.id} className="py-2 flex items-center justify-between text-xs gap-2">
                  <div className="min-w-0">
                    <div className="font-bold truncate">{r.p.name}</div>
                    <div className="text-[10px] text-stone-500">
                      {r.qty} × {formatLKR(r.price.effectivePrice)}
                      {r.price.unitDiscountAmount > 0 && ` (Std ${r.price.standardPrice})`}
                    </div>
                    {r.price.belowCostWarning && (
                      <div className="flex items-center gap-1 text-[10px] font-bold text-[#C83C3C]">
                        <AlertTriangle className="h-3 w-3" /> Below production cost!
                      </div>
                    )}
                  </div>
                  <div className="font-extrabold">{formatLKR(r.lineNet)}</div>
                </div>
              ))
            )}
          </div>

          <div className="space-y-1.5 border-t border-stone-200 pt-3 text-sm dark:border-white/10">
            <div className="flex justify-between text-xs"><span className="text-stone-500">Gross Total</span><span>{formatLKR(cartSummary.gross)}</span></div>
            <div className="flex justify-between text-xs text-[#16845B]"><span>Special Discounts</span><span>-{formatLKR(cartSummary.discount)}</span></div>
            <div className="flex justify-between text-lg font-extrabold text-[#4A2C20] dark:text-[#DFB66E] pt-1">
              <span>Net Payable</span>
              <span>{formatLKR(cartSummary.net)}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {(['cash', 'credit', 'bank_transfer', 'partial'] as PaymentMethod[]).map((m) => (
              <button
                key={m}
                onClick={() => setPaymentMethod(m)}
                className={`rounded-xl py-2 text-xs font-bold capitalize transition ${
                  paymentMethod === m
                    ? 'bg-[#C89545] text-white'
                    : 'bg-[#F8F4ED] text-[#4A2C20] dark:bg-white/10 dark:text-stone-200'
                }`}
              >
                {m.replace('_', ' ')}
              </button>
            ))}
          </div>

          {paymentMethod === 'partial' && (
            <label className="block text-xs">
              <span className="font-semibold text-stone-500">Amount Paid Now (LKR)</span>
              <input
                type="number"
                min={0}
                max={cartSummary.net}
                value={amountPaid}
                onChange={(e) => setAmountPaid(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2 font-bold dark:bg-white/5 dark:border-white/10"
              />
            </label>
          )}

          <button
            onClick={handleCheckout}
            disabled={cartSummary.rows.length === 0}
            className="w-full rounded-xl bg-[#4A2C20] py-3 text-sm font-extrabold text-white shadow hover:bg-[#341E15] disabled:opacity-40"
          >
            Create Invoice & Print
          </button>

          {/* Recent invoices quick print */}
          <div className="border-t border-stone-200 pt-3 dark:border-white/10">
            <div className="mb-2 text-[11px] font-bold uppercase text-stone-400">Latest Invoices</div>
            <div className="space-y-1.5 max-h-36 overflow-y-auto">
              {state.deliveries.slice(0, 5).map((inv) => (
                <div key={inv.id} className="flex items-center justify-between text-xs bg-[#F8F4ED]/60 px-2.5 py-1.5 rounded-lg dark:bg-white/5">
                  <span className="font-bold">{inv.invoiceNo}</span>
                  <span>{formatLKR(inv.netPayable)}</span>
                  <button
                    aria-label={`Preview invoice ${inv.invoiceNo}`}
                    onClick={() => openPrint({ type: 'invoice', data: inv })}
                    className="text-[#4A2C20] dark:text-[#DFB66E] hover:opacity-75"
                  >
                    <Printer className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
