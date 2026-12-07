import React, { useEffect, useState } from 'react';
import { LockOpen, ReceiptText } from 'lucide-react';
import { evaluateThreeWayMatch, PostSupplierInvoiceInput } from '../p2p/engine';
import { addDays, formatDisplayDate, formatINR, round2 } from '../p2p/format';
import {
  ActionResult,
  AppState,
  JournalEntry,
  SupplierInvoice,
  ThreeWayMatchResult,
} from '../p2p/types';
import { getInvoiceStatusTone, StatusPill } from './StatusPill';

interface SupplierInvoiceViewProps {
  state: AppState;
  onPostInvoice: (
    input: PostSupplierInvoiceInput,
  ) => ActionResult<{ invoice: SupplierInvoice; journalEntry: JournalEntry; match: ThreeWayMatchResult }>;
  onReleaseBlock: (invoiceId: string) => ActionResult<SupplierInvoice>;
}

export const SupplierInvoiceView: React.FC<SupplierInvoiceViewProps> = ({
  state,
  onPostInvoice,
  onReleaseBlock,
}) => {
  const invoiceablePOs = state.purchaseOrders.filter(
    (po) => round2(po.receivedQty - po.invoicedQty) > 0,
  );

  const [selectedPoId, setSelectedPoId] = useState(invoiceablePOs[0]?.id ?? '');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [invoiceDate, setInvoiceDate] = useState(state.referenceDate);
  const [invQty, setInvQty] = useState('');
  const [invUnitPrice, setInvUnitPrice] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const selectedPO = invoiceablePOs.find((p) => p.id === selectedPoId) ?? invoiceablePOs[0];
  const supplier = selectedPO
    ? state.suppliers.find((s) => s.id === selectedPO.supplierId)
    : undefined;

  useEffect(() => {
    if (selectedPO) {
      setSelectedPoId(selectedPO.id);
      setInvQty(String(round2(selectedPO.receivedQty - selectedPO.invoicedQty)));
      setInvUnitPrice(String(selectedPO.unitPrice));
    } else {
      setSelectedPoId('');
      setInvQty('');
      setInvUnitPrice('');
    }
  }, [selectedPO?.id, invoiceablePOs.length]);

  const handlePOChange = (poId: string) => {
    setSelectedPoId(poId);
    setFormError(null);
    const po = invoiceablePOs.find((p) => p.id === poId);
    if (po) {
      setInvQty(String(round2(po.receivedQty - po.invoicedQty)));
      setInvUnitPrice(String(po.unitPrice));
    }
  };

  const parsedQty = Number(invQty);
  const parsedPrice = Number(invUnitPrice);
  const liveMatch =
    selectedPO &&
    Number.isFinite(parsedQty) &&
    parsedQty > 0 &&
    Number.isFinite(parsedPrice) &&
    parsedPrice > 0
      ? evaluateThreeWayMatch(selectedPO, parsedQty, parsedPrice)
      : null;

  const dueDate =
    supplier && invoiceDate
      ? addDays(invoiceDate, supplier.paymentTermsDays)
      : '—';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!selectedPO) {
      setFormError('No received Purchase Order selected.');
      return;
    }
    const res = onPostInvoice({
      poId: selectedPO.id,
      invoiceNumber,
      invoiceDate,
      quantity: Number(invQty),
      unitPrice: Number(invUnitPrice),
    });
    if (!res.ok) {
      setFormError(res.error || 'Could not post Supplier Invoice.');
      return;
    }
    setInvoiceNumber('');
  };

  const blockedInvoices = state.invoices.filter((i) => i.status === 'Blocked');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-[#1d2d3e]">
          Supplier Invoice & 3-Way Match (MIRO)
        </h1>
        <p className="text-sm text-[#5b738b] mt-0.5">
          Verify Purchase Order vs Goods Receipt vs Supplier Invoice with automatic 18% GST and ±2% price tolerance checks.
        </p>
      </div>

      {formError && (
        <div role="alert" className="px-4 py-3 rounded-lg bg-[#fdecec] border border-[#f4bcbc] text-[#bb0000] text-sm font-medium">
          {formError}
        </div>
      )}

      {invoiceablePOs.length === 0 ? (
        <div className="bg-white rounded-lg border border-[#d9e0e6] p-6 text-center shadow-[0_1px_4px_rgba(29,45,62,0.06)]">
          <p className="text-sm font-medium text-[#1d2d3e]">
            No Purchase Orders are currently awaiting invoicing.
          </p>
          <p className="text-xs text-[#5b738b] mt-1">
            Post a Goods Receipt first to make a Purchase Order available for Supplier Invoice entry.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-5 gap-5 items-start">
          <form
            onSubmit={handleSubmit}
            noValidate
            className="xl:col-span-2 bg-white rounded-lg border border-[#d9e0e6] p-5 shadow-[0_1px_4px_rgba(29,45,62,0.06)] space-y-4"
          >
            <h2 className="text-sm font-semibold text-[#1d2d3e]">Invoice Verification Entry</h2>

            <div>
              <label htmlFor="inv-po" className="block text-xs font-medium text-[#475569] mb-1">
                Received Purchase Order *
              </label>
              <select
                id="inv-po"
                value={selectedPO?.id ?? ''}
                onChange={(e) => handlePOChange(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#cbd5e1] rounded-md bg-white focus:outline-none focus:border-[#0a6ed1]"
              >
                {invoiceablePOs.map((po) => {
                  const sup = state.suppliers.find((s) => s.id === po.supplierId);
                  return (
                    <option key={po.id} value={po.id}>
                      {po.poNumber} · {sup?.name} · GR Qty {round2(po.receivedQty - po.invoicedQty)}
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="inv-no" className="block text-xs font-medium text-[#475569] mb-1">
                  Supplier Invoice No. *
                </label>
                <input
                  id="inv-no"
                  type="text"
                  value={invoiceNumber}
                  onChange={(e) => setInvoiceNumber(e.target.value)}
                  placeholder="e.g. INV-2026-901"
                  className="w-full px-3 py-2 text-sm font-mono border border-[#cbd5e1] rounded-md focus:outline-none focus:border-[#0a6ed1]"
                />
              </div>
              <div>
                <label htmlFor="inv-date" className="block text-xs font-medium text-[#475569] mb-1">
                  Invoice Date *
                </label>
                <input
                  id="inv-date"
                  type="date"
                  value={invoiceDate}
                  onChange={(e) => setInvoiceDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#cbd5e1] rounded-md focus:outline-none focus:border-[#0a6ed1]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="inv-qty" className="block text-xs font-medium text-[#475569] mb-1">
                  Invoice Quantity *
                </label>
                <input
                  id="inv-qty"
                  type="number"
                  min={0.01}
                  step="any"
                  value={invQty}
                  onChange={(e) => setInvQty(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#cbd5e1] rounded-md focus:outline-none focus:border-[#0a6ed1]"
                />
              </div>
              <div>
                <label htmlFor="inv-price" className="block text-xs font-medium text-[#475569] mb-1">
                  Invoice Unit Price (₹) *
                </label>
                <input
                  id="inv-price"
                  type="number"
                  min={0.01}
                  step="any"
                  value={invUnitPrice}
                  onChange={(e) => setInvUnitPrice(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#cbd5e1] rounded-md focus:outline-none focus:border-[#0a6ed1]"
                />
              </div>
            </div>

            {liveMatch && (
              <div className="p-3.5 rounded-md bg-[#f5f7f9] border border-[#dce2e8] space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#5b738b]">Net Amount</span>
                  <span className="font-mono tabular-nums font-medium">{formatINR(liveMatch.invoiceNetValue)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5b738b]">Input GST (18%)</span>
                  <span className="font-mono tabular-nums font-medium">{formatINR(liveMatch.gstAmount)}</span>
                </div>
                <div className="flex justify-between pt-1.5 border-t border-[#dce2e8] text-sm font-semibold text-[#1d2d3e]">
                  <span>Total Gross Payable</span>
                  <span className="font-mono tabular-nums">{formatINR(liveMatch.totalAmount)}</span>
                </div>
                <div className="flex justify-between text-[#5b738b] pt-1">
                  <span>Due Date (Net {supplier?.paymentTermsDays ?? 0})</span>
                  <span className="font-medium text-[#1d2d3e]">{formatDisplayDate(dueDate)}</span>
                </div>
              </div>
            )}

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md bg-[#0a6ed1] hover:bg-[#0854a0] text-white text-sm font-medium transition-colors cursor-pointer"
            >
              <ReceiptText className="w-4 h-4" />
              <span>Post Supplier Invoice</span>
            </button>
          </form>

          {/* 3-Way Match Comparison Panel */}
          <section className="xl:col-span-3 bg-white rounded-lg border border-[#d9e0e6] p-5 shadow-[0_1px_4px_rgba(29,45,62,0.06)] space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#1d2d3e]">
                3-Way Match Comparison (PO vs Goods Receipt vs Invoice)
              </h2>
              {liveMatch && (
                <StatusPill
                  label={liveMatch.isBlocked ? 'Will Block' : 'Match Passed'}
                  tone={liveMatch.isBlocked ? 'red' : 'green'}
                />
              )}
            </div>

            {liveMatch ? (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left border border-[#e5eaef] rounded-md">
                    <thead className="bg-[#f5f7f9] text-[#475569] text-xs border-b border-[#dce2e8]">
                      <tr>
                        <th className="px-3.5 py-2 font-semibold">Line Check</th>
                        <th className="px-3.5 py-2 font-semibold text-right">Purchase Order</th>
                        <th className="px-3.5 py-2 font-semibold text-right">Goods Receipt</th>
                        <th className="px-3.5 py-2 font-semibold text-right">Invoice</th>
                        <th className="px-3.5 py-2 font-semibold text-right">Result</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#edf1f5]">
                      <tr>
                        <td className="px-3.5 py-2.5 font-medium text-[#1d2d3e]">Quantity</td>
                        <td className="px-3.5 py-2.5 text-right font-mono tabular-nums">{liveMatch.poQty}</td>
                        <td className="px-3.5 py-2.5 text-right font-mono tabular-nums">{liveMatch.grQtyAvailable}</td>
                        <td className="px-3.5 py-2.5 text-right font-mono tabular-nums font-semibold">
                          {liveMatch.invoiceQty}
                        </td>
                        <td className="px-3.5 py-2.5 text-right">
                          <StatusPill
                            label={liveMatch.qtyMatches ? 'Exact Match' : 'Qty Differs'}
                            tone={liveMatch.qtyMatches ? 'green' : 'red'}
                          />
                        </td>
                      </tr>
                      <tr>
                        <td className="px-3.5 py-2.5 font-medium text-[#1d2d3e]">Unit Price</td>
                        <td className="px-3.5 py-2.5 text-right font-mono tabular-nums">
                          {formatINR(liveMatch.poUnitPrice)}
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-mono tabular-nums">
                          {formatINR(liveMatch.grUnitPrice)}
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-mono tabular-nums font-semibold">
                          {formatINR(liveMatch.invoiceUnitPrice)}
                        </td>
                        <td className="px-3.5 py-2.5 text-right">
                          <StatusPill
                            label={`${liveMatch.priceVariancePct >= 0 ? '+' : ''}${liveMatch.priceVariancePct.toFixed(2)}%`}
                            tone={liveMatch.priceWithinTolerance ? 'green' : 'red'}
                          />
                        </td>
                      </tr>
                      <tr className="bg-[#fafbfc]">
                        <td className="px-3.5 py-2.5 font-medium text-[#1d2d3e]">Net Value (Excl. GST)</td>
                        <td className="px-3.5 py-2.5 text-right font-mono tabular-nums">
                          {formatINR(liveMatch.poNetValue)}
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-mono tabular-nums">
                          {formatINR(liveMatch.grNetValue)}
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-mono tabular-nums font-semibold">
                          {formatINR(liveMatch.invoiceNetValue)}
                        </td>
                        <td className="px-3.5 py-2.5 text-right text-xs text-[#5b738b]">
                          ±2% tolerance
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {liveMatch.isBlocked ? (
                  <div role="alert" className="p-3.5 rounded-md bg-[#fdecec] border border-[#f4bcbc] text-xs text-[#bb0000] space-y-1">
                    <p className="font-semibold">3-Way Match Variance — Invoice will be saved as Blocked:</p>
                    <ul className="list-disc pl-4 space-y-0.5">
                      {liveMatch.reasons.map((r) => (
                        <li key={r}>{r}</li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <div className="p-3.5 rounded-md bg-[#ebf5ee] border border-[#b7dfc5] text-xs text-[#107e3e] font-medium">
                    All 3-way checks passed. Posting will set status to Open and credit 210000 Trade Payables.
                  </div>
                )}

                <div className="text-xs text-[#5b738b] border-t border-[#edf1f5] pt-3 space-y-1">
                  <div className="font-semibold text-[#1d2d3e]">Journal Posting Preview:</div>
                  <div className="flex justify-between">
                    <span>Dr 211000 GR/IR Clearing</span>
                    <span className="font-mono tabular-nums">{formatINR(liveMatch.invoiceNetValue)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Dr 150000 Input GST (18%)</span>
                    <span className="font-mono tabular-nums">{formatINR(liveMatch.gstAmount)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Cr 210000 Trade Payables</span>
                    <span className="font-mono tabular-nums">{formatINR(liveMatch.totalAmount)}</span>
                  </div>
                </div>
              </>
            ) : (
              <p className="text-xs text-[#5b738b]">Enter positive quantity and unit price to preview 3-way match.</p>
            )}
          </section>
        </div>
      )}

      {/* Supplier Invoices Ledger (with Release Block action) */}
      <section className="bg-white rounded-lg border border-[#d9e0e6] shadow-[0_1px_4px_rgba(29,45,62,0.06)] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#e5eaef] flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[#1d2d3e]">
            Supplier Invoices ({state.invoices.length})
          </h2>
          <span className="text-xs text-[#5b738b]">
            {blockedInvoices.length} Blocked · Click &ldquo;Release block&rdquo; to approve for Payment Run
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs sm:text-sm text-left">
            <thead className="bg-[#f5f7f9] text-[#475569] text-xs border-b border-[#dce2e8]">
              <tr>
                <th className="px-3 py-2.5 font-semibold whitespace-nowrap">Invoice No.</th>
                <th className="px-3 py-2.5 font-semibold whitespace-nowrap">PO No.</th>
                <th className="px-3 py-2.5 font-semibold">Supplier</th>
                <th className="px-3 py-2.5 font-semibold whitespace-nowrap">Inv. Date</th>
                <th className="px-3 py-2.5 font-semibold whitespace-nowrap">Due Date</th>
                <th className="px-3 py-2.5 font-semibold text-right whitespace-nowrap">Net</th>
                <th className="px-3 py-2.5 font-semibold text-right whitespace-nowrap">GST 18%</th>
                <th className="px-3 py-2.5 font-semibold text-right whitespace-nowrap">Total</th>
                <th className="px-3 py-2.5 font-semibold whitespace-nowrap">Status</th>
                <th className="px-3 py-2.5 font-semibold text-right whitespace-nowrap">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#edf1f5]">
              {state.invoices.map((inv) => {
                const po = state.purchaseOrders.find((p) => p.id === inv.poId);
                const sup = state.suppliers.find((s) => s.id === inv.supplierId);
                return (
                  <tr key={inv.id} className="hover:bg-[#f8fafc]">
                    <td className="px-3 py-2.5 font-mono text-xs font-semibold text-[#0854a0] whitespace-nowrap">
                      <div>{inv.invoiceNumber}</div>
                      {inv.blockReason && (
                        <div className="text-[11px] font-sans font-normal text-[#bb0000] max-w-[165px] truncate" title={inv.blockReason}>
                          {inv.blockReason}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-xs text-[#475569] whitespace-nowrap">{po?.poNumber}</td>
                    <td className="px-3 py-2.5 text-[#1d2d3e] max-w-[160px] truncate">{sup?.name}</td>
                    <td className="px-3 py-2.5 text-xs text-[#5b738b] whitespace-nowrap">
                      {formatDisplayDate(inv.invoiceDate)}
                    </td>
                    <td className="px-3 py-2.5 text-xs text-[#5b738b] whitespace-nowrap">
                      {formatDisplayDate(inv.dueDate)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums whitespace-nowrap">
                      {formatINR(inv.netAmount)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[#5b738b] whitespace-nowrap">
                      {formatINR(inv.gstAmount)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums font-semibold whitespace-nowrap">
                      {formatINR(inv.totalAmount)}
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <StatusPill label={inv.status} tone={getInvoiceStatusTone(inv.status)} />
                    </td>
                    <td className="px-3 py-2.5 text-right whitespace-nowrap">
                      {inv.status === 'Blocked' ? (
                        <button
                          type="button"
                          onClick={() => onReleaseBlock(inv.id)}
                          aria-label={`Release block on ${inv.invoiceNumber}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium bg-[#0a6ed1] hover:bg-[#0854a0] text-white cursor-pointer whitespace-nowrap"
                        >
                          <LockOpen className="w-3.5 h-3.5" />
                          <span>Release block</span>
                        </button>
                      ) : (
                        <span className="text-xs text-[#8396a8]">—</span>
                      )}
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
