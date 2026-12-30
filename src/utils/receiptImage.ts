import type { PrintDocPayload } from '../context/ERPContext';
import type { ERPState } from '../types/erp';
import { formatLKR } from './accounting';

type Align = 'left' | 'center' | 'right';
type Row =
  | { kind: 'text'; text: string; align?: Align; bold?: boolean; size?: number }
  | { kind: 'pair'; left: string; right: string; bold?: boolean; size?: number }
  | { kind: 'rule'; dashed?: boolean }
  | { kind: 'gap'; h: number };

const text = (t: string, opts: { align?: Align; bold?: boolean; size?: number } = {}): Row => ({ kind: 'text', text: t, ...opts });
const pair = (left: string, right: string | number, bold = false, size = 1): Row => ({ kind: 'pair', left, right: String(right), bold, size });
const rule: Row = { kind: 'rule' };
const dashed: Row = { kind: 'rule', dashed: true };

/** The receipt as plain rows: the same facts as the on-screen preview, laid out for a paper roll. */
export function receiptRows(doc: PrintDocPayload, state: ERPState, includeCost: boolean): Row[] {
  const shop = (id: string) => state.shops.find((s) => s.id === id)?.name || '—';
  const dist = (id?: string) => state.distributors.find((d) => d.id === id)?.name || '—';
  const title = (t: string) => [text(t, { align: 'center', bold: true, size: 1.1 }), dashed];
  const { settings } = state;
  const rows: Row[] = [text(settings.businessName, { align: 'center', bold: true, size: 1.6 })];
  if (settings.address) rows.push(text(settings.address, { align: 'center', size: 0.9 }));
  if (settings.phone) rows.push(text(`Tel: ${settings.phone}`, { align: 'center', size: 0.9 }));
  rows.push(rule);

  if (doc.type === 'invoice') {
    const d = doc.data;
    rows.push(...title('DELIVERY INVOICE'), pair(d.invoiceNo, `${d.date} ${d.time}`), pair('Shop', shop(d.shopId), true), pair('Distributor', dist(d.distributorId)), rule);
    d.lines.forEach((l) => {
      rows.push(text(l.productName, { bold: true }));
      rows.push(pair(`  ${l.quantity} x ${formatLKR(l.standardUnitPrice)}${l.unitDiscountAmount > 0 ? ` (-${formatLKR(l.unitDiscountAmount)})` : ''}`, formatLKR(l.netLineTotal)));
    });
    rows.push(rule, pair('Gross total', formatLKR(d.grossTotal)));
    if (d.totalDiscount > 0) rows.push(pair('Discounts', `-${formatLKR(d.totalDiscount)}`));
    if (d.returnDeduction > 0) rows.push(pair('Returns', `-${formatLKR(d.returnDeduction)}`));
    rows.push(pair('NET PAYABLE', formatLKR(d.netPayable), true, 1.3), pair(`Paid (${d.paymentMethod.replace('_', ' ')})`, formatLKR(d.amountPaid)), pair('Balance due', formatLKR(d.balanceDue), true));
  } else if (doc.type === 'return') {
    const d = doc.data;
    rows.push(...title(includeCost ? 'RETURN NOTE (INTERNAL)' : 'RETURN NOTE'), pair(d.returnNo, d.date), pair('Invoice', d.invoiceNo), pair('Shop', shop(d.shopId), true), rule);
    d.lines.forEach((l) => {
      rows.push(text(l.productName, { bold: true }), pair(`  ${l.quantity} x ${formatLKR(l.originalEffectiveUnitPrice)}`, `-${formatLKR(l.customerAdjustment)}`));
      if (includeCost) rows.push(pair(`  ${l.classification.replace(/_/g, ' ')}, loss`, formatLKR(l.writeOffLoss)));
    });
    rows.push(rule, pair('BILL DEDUCTION', formatLKR(d.totalCustomerAdjustment), true, 1.2));
    if (includeCost) rows.push(pair('Returned cost', formatLKR(d.totalProductionCostReturned)), pair('Return loss', formatLKR(d.totalWriteOffLoss)));
    if (d.notes) rows.push(text(`Notes: ${d.notes}`));
  } else if (doc.type === 'receipt') {
    const d = doc.data;
    rows.push(...title('PAYMENT RECEIPT'), pair(d.receiptNo, `${d.date} ${d.time}`), pair('Shop', shop(d.shopId), true));
    if (d.invoiceNo) rows.push(pair('Invoice', d.invoiceNo));
    rows.push(pair('Method', d.method.replace('_', ' ')), rule, pair('RECEIVED', formatLKR(d.amount), true, 1.3));
  } else if (doc.type === 'loading') {
    const d = doc.data;
    rows.push(...title('STOCK LOADING NOTE'), pair(d.noteNo, `${d.date} ${d.time}`), pair('Distributor', dist(d.distributorId), true), rule);
    d.lines.forEach((l) => rows.push(pair(`${l.productName} x ${l.quantity}`, formatLKR(l.quantity * l.unitSellingPrice))));
    rows.push(rule, pair('TOTAL VALUE', formatLKR(d.totalSellingValue), true, 1.2));
  } else if (doc.type === 'settlement') {
    const d = doc.data;
    rows.push(...title('DAILY SETTLEMENT'), pair(d.settlementNo, d.date), pair('Distributor', dist(d.distributorId), true), rule,
      pair('Loaded qty', d.loadedQty), pair('Delivered qty', d.deliveredQty), pair('Shop returns qty', d.returnedFromShopsQty), pair('Back to bakery qty', d.stockReturnedToBakeryQty), dashed,
      pair('Gross', formatLKR(d.grossDistributionValue)), pair('Discounts', `-${formatLKR(d.totalDiscounts)}`), pair('Returns', `-${formatLKR(d.returnNoteValue)}`), pair('Net sales', formatLKR(d.netSalesRevenue), true),
      pair('Credit sales', formatLKR(d.creditSales)), dashed, pair('Expected cash', formatLKR(d.expectedCash)), pair('Actual cash', formatLKR(d.actualCash)), pair('DIFFERENCE', formatLKR(d.cashDifference), true, 1.2));
  } else {
    rows.push(...title(doc.title), text(doc.subtitle, { align: 'center', size: 0.9 }));
    doc.rows.forEach((r) => rows.push(pair(r.label, r.value, r.highlight)));
  }

  rows.push({ kind: 'gap', h: 2.6 }, pair('....................', '....................'), pair('Prepared by', 'Received by', false, 0.9));
  if (settings.invoiceFooter) rows.push({ kind: 'gap', h: 0.5 }, text(settings.invoiceFooter, { align: 'center', size: 0.9 }));
  rows.push({ kind: 'gap', h: 2 });
  return rows;
}

/** Black-on-white PNG at the exact dot width of an 80mm (576) or 58mm (384) thermal head. */
export async function receiptToPng(rows: Row[], width: 576 | 384): Promise<Blob> {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  const base = width === 576 ? 25 : 20;
  const pad = 8;
  const inner = width - pad * 2;

  const wrap = (value: string, max: number): string[] => {
    const lines: string[] = [];
    let line = '';
    for (const word of value.trimEnd().split(' ')) {
      const next = line ? `${line} ${word}` : word;
      if (line.trim() && ctx.measureText(next).width > max) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    return [...lines, line];
  };

  const run = (draw: boolean): number => {
    let y = pad;
    for (const row of rows) {
      if (row.kind === 'gap') { y += row.h * base; continue; }
      if (row.kind === 'rule') {
        y += 8;
        if (draw) {
          ctx.setLineDash(row.dashed ? [6, 5] : []);
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(pad, y); ctx.lineTo(width - pad, y); ctx.stroke();
        }
        y += 10;
        continue;
      }
      const px = Math.round(base * (row.size ?? 1));
      const lh = Math.round(px * 1.4);
      ctx.font = `${row.bold ? 700 : 500} ${px}px system-ui, -apple-system, "Noto Sans Sinhala", sans-serif`;
      const right = row.kind === 'pair' ? row.right : '';
      const rightWidth = right ? ctx.measureText(right).width + 14 : 0;
      // A long right-hand value (such as a shop name) moves to its own wrapped lines.
      const stacked = rightWidth > inner * 0.68;
      const left = wrap(row.kind === 'pair' ? row.left : row.text, stacked ? inner : inner - rightWidth);
      const align: Align = row.kind === 'text' ? row.align ?? 'left' : 'left';
      left.forEach((line, i) => {
        if (draw) {
          ctx.textAlign = align;
          ctx.fillText(line, align === 'center' ? width / 2 : pad, y + i * lh + px);
        }
      });
      y += left.length * lh;
      if (right) {
        const lines = stacked ? wrap(right, inner) : [right];
        lines.forEach((line, i) => {
          if (draw) { ctx.textAlign = 'right'; ctx.fillText(line, width - pad, (stacked ? y + i * lh : y - lh) + px); }
        });
        if (stacked) y += lines.length * lh;
      }
    }
    return Math.ceil(y + pad);
  };

  const height = run(false);
  canvas.width = width;
  canvas.height = height;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#000';
  ctx.strokeStyle = '#000';
  run(true);
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Image failed'))), 'image/png')
  );
}
