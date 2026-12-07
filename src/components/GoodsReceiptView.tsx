import React, { useEffect, useState } from 'react';
import { PackageCheck } from 'lucide-react';
import { PostGoodsReceiptInput } from '../p2p/engine';
import { formatDisplayDate, formatINR, round2 } from '../p2p/format';
import { ActionResult, AppState, GoodsReceipt, JournalEntry } from '../p2p/types';
import { getPOStatusTone, StatusPill } from './StatusPill';

interface GoodsReceiptViewProps {
  state: AppState;
  onPostGoodsReceipt: (
    input: PostGoodsReceiptInput,
  ) => ActionResult<{ goodsReceipt: GoodsReceipt; journalEntry: JournalEntry }>;
}

export const GoodsReceiptView: React.FC<GoodsReceiptViewProps> = ({
  state,
  onPostGoodsReceipt,
}) => {
  const openPOs = state.purchaseOrders.filter(
    (po) =>
      (po.status === 'Ordered' || po.status === 'Partially Received') &&
      po.receivedQty < po.quantity,
  );

  const [selectedPoId, setSelectedPoId] = useState(openPOs[0]?.id ?? '');
  const [qtyReceived, setQtyReceived] = useState('');
  const [receiptDate, setReceiptDate] = useState(state.referenceDate);
  const [formError, setFormError] = useState<string | null>(null);

  const selectedPO = openPOs.find((p) => p.id === selectedPoId) ?? openPOs[0];
  const openQty = selectedPO ? round2(selectedPO.quantity - selectedPO.receivedQty) : 0;

  useEffect(() => {
    if (selectedPO) {
      setSelectedPoId(selectedPO.id);
      setQtyReceived(String(round2(selectedPO.quantity - selectedPO.receivedQty)));
    } else {
      setSelectedPoId('');
      setQtyReceived('');
    }
  }, [selectedPO?.id, openPOs.length]);

  const handlePOChange = (poId: string) => {
    setSelectedPoId(poId);
    setFormError(null);
    const po = openPOs.find((p) => p.id === poId);
    if (po) {
      setQtyReceived(String(round2(po.quantity - po.receivedQty)));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!selectedPO) {
      setFormError('No open Purchase Order selected.');
      return;
    }
    const res = onPostGoodsReceipt({
      poId: selectedPO.id,
      quantityReceived: Number(qtyReceived),
      receiptDate,
    });
    if (!res.ok) {
      setFormError(res.error || 'Could not post Goods Receipt.');
    }
  };

  const parsedQty = Number(qtyReceived);
  const receiptAmount =
    selectedPO && Number.isFinite(parsedQty) && parsedQty > 0
      ? round2(parsedQty * selectedPO.unitPrice)
      : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-[#1d2d3e]">Post Goods Receipt (MIGO)</h1>
        <p className="text-sm text-[#5b738b] mt-0.5">
          Confirm physical receipt against an open Purchase Order. Automatically posts Dr Expense G/L / Cr 211000 GR/IR Clearing.
        </p>
      </div>

      {formError && (
        <div role="alert" className="px-4 py-3 rounded-lg bg-[#fdecec] border border-[#f4bcbc] text-[#bb0000] text-sm font-medium">
          {formError}
        </div>
      )}

      {openPOs.length === 0 ? (
        <div className="bg-white rounded-lg border border-[#d9e0e6] p-8 text-center shadow-[0_1px_4px_rgba(29,45,62,0.06)]">
          <p className="text-sm font-medium text-[#1d2d3e]">
            All approved Purchase Orders have been fully received.
          </p>
          <p className="text-xs text-[#5b738b] mt-1">
            Create a new Purchase Order or approve a Pending Approval PO to post a Goods Receipt.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
          <form
            onSubmit={handleSubmit}
            noValidate
            className="lg:col-span-2 bg-white rounded-lg border border-[#d9e0e6] p-5 shadow-[0_1px_4px_rgba(29,45,62,0.06)] space-y-4"
          >
            <h2 className="text-sm font-semibold text-[#1d2d3e]">Goods Receipt Entry</h2>

            <div>
              <label htmlFor="gr-po" className="block text-xs font-medium text-[#475569] mb-1">
                Open Purchase Order *
              </label>
              <select
                id="gr-po"
                value={selectedPO?.id ?? ''}
                onChange={(e) => handlePOChange(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#cbd5e1] rounded-md bg-white focus:outline-none focus:border-[#0a6ed1]"
              >
                {openPOs.map((po) => {
                  const sup = state.suppliers.find((s) => s.id === po.supplierId);
                  const rem = round2(po.quantity - po.receivedQty);
                  return (
                    <option key={po.id} value={po.id}>
                      {po.poNumber} · {sup?.name} · {po.description} (Open qty: {rem})
                    </option>
                  );
                })}
              </select>
            </div>

            {selectedPO && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-md bg-[#f5f7f9] border border-[#dce2e8] text-xs">
                <div>
                  <span className="text-[#5b738b] block">Ordered Qty</span>
                  <span className="font-mono tabular-nums font-semibold text-[#1d2d3e]">
                    {selectedPO.quantity}
                  </span>
                </div>
                <div>
                  <span className="text-[#5b738b] block">Already Received</span>
                  <span className="font-mono tabular-nums font-semibold text-[#1d2d3e]">
                    {selectedPO.receivedQty}
                  </span>
                </div>
                <div>
                  <span className="text-[#5b738b] block">Open Qty</span>
                  <span className="font-mono tabular-nums font-semibold text-[#0a6ed1]">
                    {openQty}
                  </span>
                </div>
                <div>
                  <span className="text-[#5b738b] block">Unit Price</span>
                  <span className="font-mono tabular-nums font-semibold text-[#1d2d3e]">
                    {formatINR(selectedPO.unitPrice)}
                  </span>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="gr-qty" className="block text-xs font-medium text-[#475569] mb-1">
                  Quantity Received (Partial Allowed, Max {openQty}) *
                </label>
                <input
                  id="gr-qty"
                  type="number"
                  min={0.01}
                  max={openQty}
                  step="any"
                  value={qtyReceived}
                  onChange={(e) => setQtyReceived(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#cbd5e1] rounded-md focus:outline-none focus:border-[#0a6ed1]"
                />
              </div>

              <div>
                <label htmlFor="gr-date" className="block text-xs font-medium text-[#475569] mb-1">
                  Posting / Receipt Date *
                </label>
                <input
                  id="gr-date"
                  type="date"
                  value={receiptDate}
                  onChange={(e) => setReceiptDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#cbd5e1] rounded-md focus:outline-none focus:border-[#0a6ed1]"
                />
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-[#5b738b]">
                Receipt Valuation: <strong className="font-mono tabular-nums text-[#1d2d3e]">{formatINR(receiptAmount)}</strong>
              </span>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2 rounded-md bg-[#0a6ed1] hover:bg-[#0854a0] text-white text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <PackageCheck className="w-4 h-4" />
                <span>Post Goods Receipt</span>
              </button>
            </div>
          </form>

          {/* Accounting Preview */}
          <aside className="bg-white rounded-lg border border-[#d9e0e6] p-5 shadow-[0_1px_4px_rgba(29,45,62,0.06)] space-y-3">
            <h2 className="text-sm font-semibold text-[#1d2d3e]">Accounting Preview</h2>
            <p className="text-xs text-[#5b738b]">
              Automatic double-entry posting generated upon receipt:
            </p>
            {selectedPO && (
              <div className="space-y-2 text-xs border-t border-[#edf1f5] pt-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#107e3e] font-medium">
                    Dr {selectedPO.glAccountCode} · {state.glAccounts.find((g) => g.code === selectedPO.glAccountCode)?.name}
                  </span>
                  <span className="font-mono tabular-nums font-semibold">{formatINR(receiptAmount)}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#0854a0] font-medium">
                    Cr 211000 · GR/IR Clearing
                  </span>
                  <span className="font-mono tabular-nums font-semibold">{formatINR(receiptAmount)}</span>
                </div>
                <div className="pt-2 border-t border-[#edf1f5] flex items-center justify-between text-[#5b738b]">
                  <span>PO Status After Post</span>
                  <StatusPill
                    label={
                      Number.isFinite(parsedQty) && parsedQty >= openQty - 0.0001
                        ? 'Received'
                        : 'Partially Received'
                    }
                    tone={getPOStatusTone(
                      Number.isFinite(parsedQty) && parsedQty >= openQty - 0.0001
                        ? 'Received'
                        : 'Partially Received',
                    )}
                  />
                </div>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* Posted Goods Receipts History */}
      <section className="bg-white rounded-lg border border-[#d9e0e6] shadow-[0_1px_4px_rgba(29,45,62,0.06)] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#e5eaef] flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#1d2d3e]">
            Goods Receipt Log ({state.goodsReceipts.length})
          </h2>
          <span className="text-xs text-[#5b738b]">Most recent first</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#f5f7f9] text-[#475569] text-xs border-b border-[#dce2e8]">
              <tr>
                <th className="px-4 py-2.5 font-semibold">GR No.</th>
                <th className="px-4 py-2.5 font-semibold">Date</th>
                <th className="px-4 py-2.5 font-semibold">PO No.</th>
                <th className="px-4 py-2.5 font-semibold">Supplier</th>
                <th className="px-4 py-2.5 font-semibold text-right">Qty Received</th>
                <th className="px-4 py-2.5 font-semibold text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#edf1f5]">
              {state.goodsReceipts.map((gr) => {
                const po = state.purchaseOrders.find((p) => p.id === gr.poId);
                const sup = po ? state.suppliers.find((s) => s.id === po.supplierId) : undefined;
                return (
                  <tr key={gr.id} className="hover:bg-[#f8fafc]">
                    <td className="px-4 py-2.5 font-mono text-xs font-semibold text-[#0854a0]">
                      {gr.grNumber}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-[#5b738b] whitespace-nowrap">
                      {formatDisplayDate(gr.receiptDate)}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs text-[#1d2d3e]">
                      {po?.poNumber}
                    </td>
                    <td className="px-4 py-2.5 text-[#1d2d3e]">{sup?.name}</td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                      {gr.quantityReceived}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums font-medium">
                      {formatINR(gr.amount)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
