import { ResponsiveDialog } from '../ui/ResponsiveDialog';
import React, { useEffect, useState } from 'react';
import { Bluetooth, Printer, X, FileText } from 'lucide-react';
import { useERP } from '../../context/ERPContext';
import type { PrinterFormat } from '../../types/erp';
import { formatLKR } from '../../utils/accounting';
import { receiptRows, receiptToPng } from '../../utils/receiptImage';

export const PrintableDocumentModal: React.FC = () => {
  const { printDoc, closePrint, state, notify } = useERP();
  const si = state.settings.language === 'si';
  const [receipt, setReceipt] = useState<File | null>(null);
  const [includeProductionCost, setIncludeProductionCost] = useState(true);
  const [format, setFormat] = useState<PrinterFormat>(state.settings.defaultPrinterFormat);

  // Drawn as soon as the preview opens: iPhone only allows sharing straight from the tap.
  useEffect(() => {
    setReceipt(null);
    if (!printDoc) return;
    let current = true;
    const ref =
      printDoc.type === 'invoice' ? printDoc.data.invoiceNo
      : printDoc.type === 'return' ? printDoc.data.returnNo
      : printDoc.type === 'receipt' ? printDoc.data.receiptNo
      : printDoc.type === 'loading' ? printDoc.data.noteNo
      : printDoc.type === 'settlement' ? printDoc.data.settlementNo
      : 'report';
    receiptToPng(receiptRows(printDoc, state, includeProductionCost), format === '58mm' ? 384 : 576)
      .then((blob) => { if (current) setReceipt(new File([blob], `${ref}.png`, { type: 'image/png' })); })
      .catch(() => { if (current) notify('Could not prepare the receipt image.', 'error'); });
    return () => { current = false; };
  }, [printDoc, state, includeProductionCost, format, notify]);

  if (!printDoc) return null;

  const { settings } = state;
  const shopName = (id: string) => state.shops.find((s) => s.id === id)?.name || id;
  const shopObj = (id: string) => state.shops.find((s) => s.id === id);
  const distName = (id?: string) => state.distributors.find((d) => d.id === id)?.name || '—';

  const widthClass =
    format === 'a4'
      ? 'max-w-[790px] print-a4 text-sm'
      : format === '80mm'
        ? 'max-w-[330px] print-80mm text-xs font-mono'
        : 'max-w-[240px] print-58mm text-[10px] font-mono';

  const handlePrint = () => {
    window.print();
  };

  const handleBluetooth = async () => {
    if (!receipt) return;
    if (navigator.canShare?.({ files: [receipt] })) {
      try {
        await navigator.share({ files: [receipt] });
      } catch (err) {
        if ((err as Error).name !== 'AbortError') notify('Could not open the share menu. Try again.', 'error');
      }
      return;
    }
    const url = URL.createObjectURL(receipt);
    const a = document.createElement('a');
    a.href = url;
    a.download = receipt.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify('Receipt image downloaded. Open it in your printer app.', 'info');
  };

  return (
    <ResponsiveDialog label="Print preview" onClose={closePrint} className="print-dialog">
      <div className="print-panel flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-[#F8F4ED] dark:bg-[#221B18] shadow-2xl">
        {/* Toolbar */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-[#4A2C20]/15 bg-white dark:bg-[#2A221E] px-4 py-3">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-[#4A2C20] dark:text-[#C89545]" />
            <h3 className="font-bold text-[#4A2C20] dark:text-white">Print Preview</h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(['a4', '80mm', '58mm'] as PrinterFormat[]).map((f) => (
              <button
                key={f}
                onClick={() => setFormat(f)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold uppercase transition ${
                  format === f
                    ? 'bg-[#4A2C20] text-white'
                    : 'bg-[#F8F4ED] text-[#4A2C20] hover:bg-[#EDE5D8] dark:bg-[#3A2F2A] dark:text-[#EDE5D8]'
                }`}
              >
                {f}
              </button>
            ))}
            <button
              onClick={handleBluetooth}
              disabled={!receipt}
              className="flex items-center gap-1.5 rounded-lg bg-[#C89545] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#B28135] disabled:opacity-50"
            >
              <Bluetooth className="h-4 w-4" />
              Bluetooth
            </button>
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 rounded-lg border border-[#4A2C20]/30 px-3 py-1.5 text-xs font-bold text-[#4A2C20] dark:border-white/25 dark:text-white"
            >
              <Printer className="h-4 w-4" />
              PDF / AirPrint
            </button>
            <button
              aria-label="Close print preview"
              onClick={closePrint}
              className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <details className="no-print border-b border-[#4A2C20]/10 bg-white px-4 py-2 text-xs dark:bg-[#2A221E]">
          <summary className="cursor-pointer py-1 font-semibold text-[#8C621F] dark:text-[#DFB66E]">
            {si ? 'iPhone එකෙන් Bluetooth printer එකට print කරන විදිහ' : 'Printing to a Bluetooth printer from iPhone'}
          </summary>
          <ol className="list-decimal space-y-1 py-2 pl-5 leading-relaxed text-stone-600 dark:text-stone-300">
            <li>
              {si ? 'App Store එකෙන් මේ app එකක් දාගන්න: ' : 'Install one of these printer apps: '}
              <a className="font-bold underline" href="https://apps.apple.com/app/id6751583298" target="_blank" rel="noreferrer">BR RawPrinter</a>
              {si ? ' හෝ ' : ' or '}
              <a className="font-bold underline" href="https://apps.apple.com/app/id1599863946" target="_blank" rel="noreferrer">Thermer</a>
            </li>
            <li>{si ? 'Printer එක on කරලා, ඒ app එක ඇතුළෙන් printer එක connect කරන්න.' : 'Turn the printer on and connect it inside that app.'}</li>
            <li>{si ? 'මෙතන Bluetooth ඔබලා, share list එකෙන් ඒ app එක තෝරලා print කරන්න.' : 'Tap Bluetooth here, pick that app in the share list, then print.'}</li>
          </ol>
        </details>

        {printDoc.type === 'return' && <label className="no-print flex items-center gap-2 px-4 py-3 text-xs font-semibold">
          <input type="checkbox" checked={includeProductionCost} onChange={e => setIncludeProductionCost(e.target.checked)} />
          Include production cost (internal copy)
        </label>}
        {/* Scrollable paper preview */}
        <div tabIndex={0} role="region" aria-label="Scrollable document preview" className="paper-scroll flex-1 overflow-auto p-4 md:p-8">
          <div
            id="printable-document"
            className={`${widthClass} mx-auto w-full rounded-lg border border-stone-200 bg-white p-6 text-[#1A1A1A] shadow-md`}
          >
            {/* Header */}
            <div className="border-b-2 border-[#4A2C20] pb-3 text-center">
              {settings.showLogoOnInvoice && (
                <img
                  src={settings.logoUrl}
                  alt={settings.businessName}
                  className="mx-auto mb-1.5 h-14 w-14 rounded-full object-cover"
                />
              )}
              <div className="font-extrabold tracking-wide text-[#4A2C20] text-lg uppercase">
                {settings.businessName}
              </div>
              <div className="text-[11px] text-stone-600">{settings.address}</div>
              <div className="text-[11px] text-stone-600">Tel: {settings.phone}</div>
            </div>

            {/* Body based on document type */}
            {printDoc.type === 'invoice' && (
              <div className="mt-3 space-y-3">
                <div className="text-center font-bold uppercase tracking-wider border-b border-dashed border-stone-300 pb-1">
                  Delivery Invoice (Customer Copy)
                </div>
                <div className="grid grid-cols-2 gap-1 text-[11px]">
                  <div><span className="font-semibold">Invoice:</span> {printDoc.data.invoiceNo}</div>
                  <div className="text-right">{printDoc.data.date} {printDoc.data.time}</div>
                  <div><span className="font-semibold">Shop:</span> {shopName(printDoc.data.shopId)}</div>
                  <div className="text-right"><span className="font-semibold">Dist:</span> {distName(printDoc.data.distributorId)}</div>
                  {shopObj(printDoc.data.shopId)?.address && (
                    <div className="col-span-2 text-stone-600">{shopObj(printDoc.data.shopId)?.address}</div>
                  )}
                </div>

                {/* Items table — NEVER exposes production cost or profit */}
                <table className="w-full border-collapse text-[11px]">
                  <thead>
                    <tr className="border-y border-stone-400 text-left">
                      <th className="py-1">Item</th>
                      <th className="py-1 text-right">Qty</th>
                      <th className="py-1 text-right">Price</th>
                      <th className="py-1 text-right">Disc</th>
                      <th className="py-1 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {printDoc.data.lines.map((l, idx) => (
                      <tr key={idx} className="border-b border-dotted border-stone-300">
                        <td className="py-1 pr-1">{l.productName}</td>
                        <td className="py-1 text-right">{l.quantity}</td>
                        <td className="py-1 text-right">{l.standardUnitPrice}</td>
                        <td className="py-1 text-right">{l.unitDiscountAmount > 0 ? `-${l.unitDiscountAmount}` : '0'}</td>
                        <td className="py-1 text-right font-semibold">{formatLKR(l.netLineTotal)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="space-y-1 border-t border-stone-400 pt-2 text-[11px]">
                  <div className="flex justify-between"><span>Gross Total</span><span>{formatLKR(printDoc.data.grossTotal)}</span></div>
                  {printDoc.data.totalDiscount > 0 && (
                    <div className="flex justify-between text-emerald-700"><span>Special Discounts</span><span>-{formatLKR(printDoc.data.totalDiscount)}</span></div>
                  )}
                  {printDoc.data.returnDeduction > 0 && (
                    <div className="flex justify-between text-red-700"><span>Return Deductions</span><span>-{formatLKR(printDoc.data.returnDeduction)}</span></div>
                  )}
                  <div className="flex justify-between border-t border-stone-800 pt-1 text-sm font-extrabold">
                    <span>Net Payable</span><span>{formatLKR(printDoc.data.netPayable)}</span>
                  </div>
                  <div className="flex justify-between"><span>Paid ({printDoc.data.paymentMethod.replace('_', ' ')})</span><span>{formatLKR(printDoc.data.amountPaid)}</span></div>
                  <div className="flex justify-between font-bold"><span>Balance Due</span><span>{formatLKR(printDoc.data.balanceDue)}</span></div>
                </div>
              </div>
            )}

            {printDoc.type === 'return' && (
              <div className="mt-3 space-y-3 return-print">
                <div className="text-center font-bold uppercase border-b border-dashed border-stone-300 pb-2">
                  Return Note
                  <div className="mt-1 text-[10px] font-normal normal-case">{includeProductionCost ? 'Internal copy · production cost included' : 'Customer copy'}</div>
                </div>
                <div className="space-y-1 text-[11px]">
                  <div className="flex justify-between gap-2"><b>{printDoc.data.returnNo}</b><span>{printDoc.data.date}</span></div>
                  <div>Invoice: {printDoc.data.invoiceNo}</div>
                  <div>Shop: {shopName(printDoc.data.shopId)}</div>
                </div>
                <div className="divide-y divide-dashed divide-stone-300">
                  {printDoc.data.lines.map((l, idx) => (
                    <div key={idx} className="py-2 space-y-1 text-[11px]">
                      <div className="font-bold">{l.productName} × {l.quantity}</div>
                      {includeProductionCost && <>
                        <div className="flex justify-between gap-2"><span>Production cost / unit</span><span>{formatLKR(l.originalUnitProductionCost)}</span></div>
                        <div className="flex justify-between gap-2 font-semibold"><span>Returned cost ({l.quantity} × {formatLKR(l.originalUnitProductionCost)})</span><span>{formatLKR(l.productionCostValue)}</span></div>
                        <div className="flex justify-between gap-2"><span>Return loss</span><b>{formatLKR(l.writeOffLoss)}</b></div>
                        <div className="text-[10px] text-stone-500">{l.classification.split('_').join(' ')}</div>
                      </>}
                      <div className="flex justify-between gap-2"><span>Bill deduction ({l.quantity} × {formatLKR(l.originalEffectiveUnitPrice)})</span><b>{formatLKR(l.customerAdjustment)}</b></div>
                    </div>
                  ))}
                </div>
                <div className="border-t border-stone-800 pt-2 space-y-2 text-xs">
                  {includeProductionCost && <>
                    <div className="flex justify-between gap-2"><span>Total returned production cost</span><b>{formatLKR(printDoc.data.totalProductionCostReturned)}</b></div>
                    <div className="flex justify-between gap-2 font-extrabold"><span>Total return loss</span><span>{formatLKR(printDoc.data.totalWriteOffLoss)}</span></div>
                    <p className="text-[10px] text-stone-500">Return loss = original production cost × written-off quantity.</p>
                  </>}
                  <div className="flex justify-between gap-2 font-bold"><span>Total bill deduction</span><span>{formatLKR(printDoc.data.totalCustomerAdjustment)}</span></div>
                </div>
                {printDoc.data.notes && <p className="text-[11px]">Notes: {printDoc.data.notes}</p>}
              </div>
            )}

            {printDoc.type === 'receipt' && (
              <div className="mt-3 space-y-2 text-[11px]">
                <div className="text-center font-bold uppercase tracking-wider border-b border-dashed border-stone-300 pb-1">
                  Payment Receipt
                </div>
                <div className="flex justify-between"><span>Receipt #:</span><span className="font-bold">{printDoc.data.receiptNo}</span></div>
                <div className="flex justify-between"><span>Date:</span><span>{printDoc.data.date} {printDoc.data.time}</span></div>
                <div className="flex justify-between"><span>Shop:</span><span>{shopName(printDoc.data.shopId)}</span></div>
                {printDoc.data.invoiceNo && <div className="flex justify-between"><span>Invoice:</span><span>{printDoc.data.invoiceNo}</span></div>}
                <div className="flex justify-between"><span>Method:</span><span className="uppercase">{printDoc.data.method.replace('_', ' ')}</span></div>
                <div className="flex justify-between border-y border-stone-800 py-2 text-base font-extrabold">
                  <span>Received</span><span>{formatLKR(printDoc.data.amount)}</span>
                </div>
              </div>
            )}

            {printDoc.type === 'loading' && (
              <div className="mt-3 space-y-3 text-[11px]">
                <div className="text-center font-bold uppercase tracking-wider border-b border-dashed border-stone-300 pb-1">
                  Morning Stock Loading Note
                </div>
                <div className="flex justify-between"><span>Note #: <b>{printDoc.data.noteNo}</b></span><span>{printDoc.data.date} {printDoc.data.time}</span></div>
                <div>Distributor: <b>{distName(printDoc.data.distributorId)}</b></div>
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="border-y border-stone-400 text-left">
                      <th className="py-1">Product</th>
                      <th className="py-1 text-right">Qty</th>
                      <th className="py-1 text-right">Sell Val</th>
                    </tr>
                  </thead>
                  <tbody>
                    {printDoc.data.lines.map((l, i) => (
                      <tr key={i} className="border-b border-dotted border-stone-300">
                        <td className="py-1">{l.productName}</td>
                        <td className="py-1 text-right">{l.quantity}</td>
                        <td className="py-1 text-right">{formatLKR(l.quantity * l.unitSellingPrice)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="flex justify-between border-t border-stone-800 pt-1 font-bold text-sm">
                  <span>Total Selling Value</span>
                  <span>{formatLKR(printDoc.data.totalSellingValue)}</span>
                </div>
              </div>
            )}

            {printDoc.type === 'settlement' && (
              <div className="mt-3 space-y-1.5 text-[11px]">
                <div className="text-center font-bold uppercase tracking-wider border-b border-dashed border-stone-300 pb-1">
                  Daily Distributor Settlement
                </div>
                <div className="flex justify-between"><span>Ref #: <b>{printDoc.data.settlementNo}</b></span><span>{printDoc.data.date}</span></div>
                <div>Distributor: <b>{distName(printDoc.data.distributorId)}</b></div>
                <div className="border-t border-stone-300 pt-1 space-y-1">
                  <div className="flex justify-between"><span>Morning Loaded Qty</span><span>{printDoc.data.loadedQty}</span></div>
                  <div className="flex justify-between"><span>Delivered Qty</span><span>{printDoc.data.deliveredQty}</span></div>
                  <div className="flex justify-between"><span>Shop Returns Qty</span><span>{printDoc.data.returnedFromShopsQty}</span></div>
                  <div className="flex justify-between"><span>Returned to Bakery Qty</span><span>{printDoc.data.stockReturnedToBakeryQty}</span></div>
                  <div className="flex justify-between border-t border-dashed pt-1"><span>Gross Distribution</span><span>{formatLKR(printDoc.data.grossDistributionValue)}</span></div>
                  <div className="flex justify-between"><span>Discounts</span><span>-{formatLKR(printDoc.data.totalDiscounts)}</span></div>
                  <div className="flex justify-between"><span>Return Deductions</span><span>-{formatLKR(printDoc.data.returnNoteValue)}</span></div>
                  <div className="flex justify-between font-bold"><span>Net Sales Revenue</span><span>{formatLKR(printDoc.data.netSalesRevenue)}</span></div>
                  <div className="flex justify-between"><span>Credit Sales</span><span>{formatLKR(printDoc.data.creditSales)}</span></div>
                  <div className="flex justify-between"><span>Expected Cash</span><span>{formatLKR(printDoc.data.expectedCash)}</span></div>
                  <div className="flex justify-between"><span>Actual Cash</span><span>{formatLKR(printDoc.data.actualCash)}</span></div>
                  <div className="flex justify-between font-bold border-t border-stone-800 pt-1">
                    <span>Cash Difference</span>
                    <span>{formatLKR(printDoc.data.cashDifference)}</span>
                  </div>
                  <div className="flex justify-between text-red-700 pt-1">
                    <span>Return Prod. Cost Loss</span>
                    <span>{formatLKR(printDoc.data.returnProductionCostLoss)}</span>
                  </div>
                </div>
              </div>
            )}

            {printDoc.type === 'pnl' && (
              <div className="mt-3 space-y-2 text-xs">
                <div className="text-center font-bold uppercase tracking-wider border-b border-dashed border-stone-300 pb-1">
                  {printDoc.title}
                </div>
                <div className="text-center text-stone-500 text-[11px]">{printDoc.subtitle}</div>
                <div className="divide-y divide-stone-200 border-y border-stone-400">
                  {printDoc.rows.map((r, i) => (
                    <div
                      key={i}
                      className={`flex justify-between py-1.5 ${
                        r.highlight ? 'font-extrabold text-sm bg-stone-50 px-1' : ''
                      } ${r.danger ? 'text-red-700' : r.success ? 'text-emerald-700' : ''}`}
                    >
                      <span>{r.label}</span>
                      <span>{r.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Signature section */}
            <div className="mt-6 grid grid-cols-2 gap-6 pt-4 text-center text-[10px] text-stone-600">
              <div className="border-t border-stone-400 pt-1">Prepared By</div>
              <div className="border-t border-stone-400 pt-1">Authorized / Received</div>
            </div>
            <div className="mt-4 text-center text-[9px] text-stone-500">
              {settings.invoiceFooter}
            </div>
          </div>
        </div>
      </div>
    </ResponsiveDialog>
  );
};
