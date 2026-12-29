import React, { useState } from 'react';
import { RotateCcw, Printer, AlertCircle } from 'lucide-react';
import { useERP } from '../context/ERPContext';
import type { ReturnClassification } from '../types/erp';
import { formatLKR, isWriteOffClassification } from '../utils/accounting';
import { getTodayColombo } from '../services/erpService';
import { getT } from '../i18n/translations';

const CLASSIFICATIONS: ReturnClassification[] = [
  'unsold_reusable',
  'damaged',
  'expired',
  'unsold_non_reusable',
  'pending_inspection',
];

export const ReturnsPage: React.FC = () => {
  const { state, createReturn, openPrint, notify } = useERP();
  const t = getT(state.settings.language);
  const [invoiceId, setInvoiceId] = useState(state.deliveries[0]?.id || '');
  const [date, setDate] = useState(getTodayColombo());
  const [returnInputs, setReturnInputs] = useState<
    Record<string, { qty: number; classification: ReturnClassification }>
  >({});
  const [notes, setNotes] = useState('');

  const selectedInvoice = state.deliveries.find((d) => d.id === invoiceId);
  const shop = selectedInvoice ? state.shops.find((s) => s.id === selectedInvoice.shopId) : undefined;

  const previewTotals = (selectedInvoice?.lines || []).reduce(
    (acc, line) => {
      const entry = returnInputs[line.productId];
      if (!entry || entry.qty <= 0) return acc;
      const qty = Math.min(entry.qty, line.quantity - line.returnedQty);
      const custAdj = qty * line.effectiveUnitPrice;
      const prodCost = qty * line.unitProductionCost;
      const writeOff = isWriteOffClassification(entry.classification) ? prodCost : 0;
      return {
        customerAdj: acc.customerAdj + custAdj,
        prodCost: acc.prodCost + prodCost,
        writeOff: acc.writeOff + writeOff,
      };
    },
    { customerAdj: 0, prodCost: 0, writeOff: 0 }
  );

  const handleSubmit = () => {
    if (!selectedInvoice) return;
    const items = Object.entries(returnInputs)
      .filter(([, v]) => v.qty > 0)
      .map(([productId, v]) => ({
        productId,
        quantity: v.qty,
        classification: v.classification,
      }));
    const res = createReturn({ invoiceId: selectedInvoice.id, date, items, notes });
    if (!res.ok) {
      notify(res.error || 'Return failed', 'error');
      return;
    }
    setReturnInputs({});
    setNotes('');
    if (res.note) openPrint({ type: 'return', data: res.note });
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="xl:col-span-2 rounded-2xl border border-[#4A2C20]/10 bg-white p-5 shadow-card dark:bg-[#241D1A] dark:border-white/10 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[#4A2C20] dark:text-[#DFB66E]">
              <RotateCcw className="h-5 w-5" />
              <h3 className="text-base font-extrabold">Evening Return Collection</h3>
            </div>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="rounded-xl border border-stone-200 px-3 py-1.5 text-xs dark:bg-white/5 dark:border-white/10"
            />
          </div>

          <label className="block text-xs">
            <span className="font-semibold text-stone-500">Select Original Delivery Invoice</span>
            <select
              value={invoiceId}
              onChange={(e) => {
                setInvoiceId(e.target.value);
                setReturnInputs({});
              }}
              className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm font-bold dark:bg-[#2E2521] dark:border-white/10"
            >
              {state.deliveries.slice(0, 40).map((inv) => {
                const sh = state.shops.find((s) => s.id === inv.shopId);
                return (
                  <option key={inv.id} value={inv.id}>
                    {inv.invoiceNo} • {inv.date} • {sh?.name || inv.shopId} ({formatLKR(inv.invoiceSubtotal)})
                  </option>
                );
              })}
            </select>
          </label>

          {selectedInvoice && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-stone-200 text-stone-500 dark:border-white/10">
                    <th className="py-2">Product</th>
                    <th className="py-2 text-right">Delivered</th>
                    <th className="py-2 text-right">Already Ret.</th>
                    <th className="py-2 text-right">Eff. Price</th>
                    <th className="py-2 text-right">Cost</th>
                    <th className="py-2 text-center">Return Qty</th>
                    <th className="py-2">Classification</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 dark:divide-white/5">
                  {selectedInvoice.lines.map((line) => {
                    const maxRet = Math.max(0, line.quantity - line.returnedQty);
                    const entry = returnInputs[line.productId] || {
                      qty: 0,
                      classification: 'unsold_non_reusable' as ReturnClassification,
                    };
                    return (
                      <tr key={line.productId}>
                        <td className="py-2.5 font-bold">{line.productName}</td>
                        <td className="py-2.5 text-right">{line.quantity}</td>
                        <td className="py-2.5 text-right text-stone-500">{line.returnedQty}</td>
                        <td className="py-2.5 text-right font-semibold">{formatLKR(line.effectiveUnitPrice)}</td>
                        <td className="py-2.5 text-right text-stone-500">{formatLKR(line.unitProductionCost)}</td>
                        <td className="py-2.5 text-center">
                          <input
                            type="number"
                            min={0}
                            max={maxRet}
                            disabled={maxRet === 0}
                            value={entry.qty || ''}
                            placeholder="0"
                            onChange={(e) =>
                              setReturnInputs((prev) => ({
                                ...prev,
                                [line.productId]: {
                                  ...entry,
                                  qty: Math.min(maxRet, Math.max(0, Number(e.target.value))),
                                },
                              }))
                            }
                            className="w-16 rounded-lg border border-stone-300 px-2 py-1 text-center font-bold dark:bg-white/5 dark:border-white/15"
                          />
                        </td>
                        <td className="py-2.5">
                          <select
                            value={entry.classification}
                            onChange={(e) =>
                              setReturnInputs((prev) => ({
                                ...prev,
                                [line.productId]: {
                                  ...entry,
                                  classification: e.target.value as ReturnClassification,
                                },
                              }))
                            }
                            className="rounded-lg border border-stone-300 px-2 py-1 text-[11px] dark:bg-[#2E2521] dark:border-white/15"
                          >
                            {CLASSIFICATIONS.map((c) => (
                              <option key={c} value={c}>{t.classifications[c]}</option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <input
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional return inspection notes..."
            className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs dark:bg-white/5 dark:border-white/10"
          />
        </div>

        {/* Accounting Impact Preview */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-[#4A2C20]/10 bg-white p-5 shadow-card dark:bg-[#241D1A] dark:border-white/10 space-y-3">
            <h4 className="font-extrabold text-[#4A2C20] dark:text-white">Separated Accounting Impact</h4>
            <div className="rounded-xl bg-[#F8F4ED] p-3 text-xs space-y-2 dark:bg-white/5">
              <div className="flex justify-between">
                <span className="text-stone-600 dark:text-stone-300">Shop Invoice Deduction (Eff. Price)</span>
                <b className="text-[#4A2C20] dark:text-[#DFB66E]">{formatLKR(previewTotals.customerAdj)}</b>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-600 dark:text-stone-300">Returned Prod. Cost Value</span>
                <b>{formatLKR(previewTotals.prodCost)}</b>
              </div>
              <div className="flex justify-between border-t border-stone-300 pt-2 text-[#C83C3C]">
                <span className="font-bold">Write-Off Loss (Prod. Cost Only)</span>
                <b className="text-sm">{formatLKR(previewTotals.writeOff)}</b>
              </div>
            </div>
            <div className="flex items-start gap-2 text-[11px] text-stone-500">
              <AlertCircle className="h-4 w-4 shrink-0 text-[#C89545]" />
              <span>Reusable returns move into returned inventory with zero write-off loss. Damaged, expired, and non-reusable items record loss at original production cost.</span>
            </div>
            <button
              onClick={handleSubmit}
              disabled={previewTotals.customerAdj === 0}
              className="w-full rounded-xl bg-[#4A2C20] py-3 text-sm font-bold text-white hover:bg-[#341E15] disabled:opacity-40"
            >
              Generate Return Note {shop ? `(${shop.name})` : ''}
            </button>
          </div>

          <div className="rounded-2xl border border-[#4A2C20]/10 bg-white p-4 shadow-card dark:bg-[#241D1A] dark:border-white/10 space-y-2">
            <h4 className="text-xs font-extrabold uppercase text-stone-500">Recent Return Notes</h4>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {state.returns.slice(0, 8).map((rn) => (
                <div key={rn.id} className="flex items-center justify-between rounded-xl bg-[#F8F4ED]/70 p-2.5 text-xs dark:bg-white/5">
                  <div>
                    <div className="font-bold">{rn.returnNo} ({rn.invoiceNo})</div>
                    <div className="text-[10px] text-stone-500">
                      Ded: {formatLKR(rn.totalCustomerAdjustment)} | Loss: <span className="text-[#C83C3C] font-bold">{formatLKR(rn.totalWriteOffLoss)}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => openPrint({ type: 'return', data: rn })}
                    className="rounded-lg p-1.5 text-[#4A2C20] hover:bg-white dark:text-[#DFB66E]"
                  >
                    <Printer className="h-4 w-4" />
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
