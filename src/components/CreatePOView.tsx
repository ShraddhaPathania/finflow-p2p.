import React, { useMemo, useState } from 'react';
import { Check, FilePlus2, X } from 'lucide-react';
import { calculateCostCentreBudget, CreatePOInput } from '../p2p/engine';
import { addDays, formatDisplayDate, formatINR, round2 } from '../p2p/format';
import { ActionResult, AppState, PurchaseOrder } from '../p2p/types';
import { getPOStatusTone, StatusPill } from './StatusPill';

interface CreatePOViewProps {
  state: AppState;
  onCreatePO: (input: CreatePOInput) => ActionResult<PurchaseOrder>;
  onApprovePO: (poId: string) => ActionResult<PurchaseOrder>;
  onRejectPO: (poId: string) => ActionResult<PurchaseOrder>;
}

export const CreatePOView: React.FC<CreatePOViewProps> = ({
  state,
  onCreatePO,
  onApprovePO,
  onRejectPO,
}) => {
  const poEligibleGLs = useMemo(
    () =>
      state.glAccounts
        .filter((g) => g.type === 'Expense' || g.code === '140000')
        .sort((a, b) => (a.type === 'Expense' && b.type !== 'Expense' ? -1 : 0)),
    [state.glAccounts],
  );

  const [supplierId, setSupplierId] = useState(state.suppliers[0]?.id ?? '');
  const [costCentreId, setCostCentreId] = useState(state.costCentres[0]?.id ?? '');
  const [glAccountCode, setGlAccountCode] = useState('610100');
  const [description, setDescription] = useState('');
  const [quantity, setQuantity] = useState('10');
  const [unitPrice, setUnitPrice] = useState('2500');
  const [deliveryDate, setDeliveryDate] = useState(addDays(state.referenceDate, 10));
  const [formError, setFormError] = useState<string | null>(null);

  const parsedQty = Number(quantity);
  const parsedPrice = Number(unitPrice);
  const netValue =
    Number.isFinite(parsedQty) &&
    parsedQty > 0 &&
    Number.isFinite(parsedPrice) &&
    parsedPrice > 0
      ? round2(parsedQty * parsedPrice)
      : 0;

  const budgetSummary = calculateCostCentreBudget(state, costCentreId);
  const annualBudget = budgetSummary?.costCentre.annualBudget ?? 0;
  const currentUsed = budgetSummary?.totalUsed ?? 0;
  const usedAfter = round2(currentUsed + netValue);
  const availableAfter = round2(annualBudget - usedAfter);
  const pctAfter = annualBudget > 0 ? round2((usedAfter / annualBudget) * 100) : 0;

  const isOver100 = pctAfter > 100;
  const isWarning90 = pctAfter > 90 && pctAfter <= 100;

  const pendingApprovals = state.purchaseOrders.filter(
    (po) => po.status === 'Pending Approval',
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const res = onCreatePO({
      supplierId,
      costCentreId,
      glAccountCode,
      description,
      quantity: Number(quantity),
      unitPrice: Number(unitPrice),
      deliveryDate,
    });
    if (!res.ok) {
      setFormError(res.error || 'Could not create Purchase Order.');
      return;
    }
    setDescription('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-[#1d2d3e]">Create Purchase Order</h1>
        <p className="text-sm text-[#5b738b] mt-0.5">
          Raise a Purchase Order with real-time Cost Centre budget availability checks and approval controls.
        </p>
      </div>

      {formError && (
        <div role="alert" className="px-4 py-3 rounded-lg bg-[#fdecec] border border-[#f4bcbc] text-[#bb0000] text-sm font-medium">
          {formError}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="lg:col-span-2 bg-white rounded-lg border border-[#d9e0e6] p-5 shadow-[0_1px_4px_rgba(29,45,62,0.06)] space-y-4"
        >
          <h2 className="text-sm font-semibold text-[#1d2d3e]">Purchase Order Details</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="po-supplier" className="block text-xs font-medium text-[#475569] mb-1">
                Supplier *
              </label>
              <select
                id="po-supplier"
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#cbd5e1] rounded-md bg-white focus:outline-none focus:border-[#0a6ed1]"
              >
                {state.suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.id} · {s.name} (Net {s.paymentTermsDays})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="po-cc" className="block text-xs font-medium text-[#475569] mb-1">
                Cost Centre *
              </label>
              <select
                id="po-cc"
                value={costCentreId}
                onChange={(e) => setCostCentreId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#cbd5e1] rounded-md bg-white focus:outline-none focus:border-[#0a6ed1]"
              >
                {state.costCentres.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.id} · {c.name} ({c.owner})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="po-gl" className="block text-xs font-medium text-[#475569] mb-1">
                G/L Account *
              </label>
              <select
                id="po-gl"
                value={glAccountCode}
                onChange={(e) => setGlAccountCode(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#cbd5e1] rounded-md bg-white focus:outline-none focus:border-[#0a6ed1]"
              >
                {poEligibleGLs.map((g) => (
                  <option key={g.code} value={g.code}>
                    {g.code} · {g.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="po-delivery" className="block text-xs font-medium text-[#475569] mb-1">
                Delivery Date *
              </label>
              <input
                id="po-delivery"
                type="date"
                value={deliveryDate}
                onChange={(e) => setDeliveryDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#cbd5e1] rounded-md focus:outline-none focus:border-[#0a6ed1]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="po-desc" className="block text-xs font-medium text-[#475569] mb-1">
              Item Description *
            </label>
            <input
              id="po-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Digital Campaign Creatives & Print Collateral"
              className="w-full px-3 py-2 text-sm border border-[#cbd5e1] rounded-md focus:outline-none focus:border-[#0a6ed1]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="po-qty" className="block text-xs font-medium text-[#475569] mb-1">
                Quantity *
              </label>
              <input
                id="po-qty"
                type="number"
                min={1}
                step="any"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#cbd5e1] rounded-md focus:outline-none focus:border-[#0a6ed1]"
              />
            </div>
            <div>
              <label htmlFor="po-price" className="block text-xs font-medium text-[#475569] mb-1">
                Unit Price (₹) *
              </label>
              <input
                id="po-price"
                type="number"
                min={1}
                step="any"
                value={unitPrice}
                onChange={(e) => setUnitPrice(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#cbd5e1] rounded-md focus:outline-none focus:border-[#0a6ed1]"
              />
            </div>
            <div>
              <span className="block text-xs font-medium text-[#475569] mb-1">
                Net PO Value
              </span>
              <div className="px-3 py-2 text-sm font-mono tabular-nums font-semibold bg-[#f5f7f9] border border-[#dce2e8] rounded-md text-[#1d2d3e]">
                {formatINR(netValue)}
              </div>
            </div>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[#5b738b]">
              {isOver100
                ? 'Blocked: exceeds 100% of annual cost centre budget.'
                : isWarning90
                  ? 'Warning (>90%): will save as Pending Approval.'
                  : 'Within 90% threshold: saves directly as Ordered.'}
            </span>
            <button
              type="submit"
              disabled={isOver100}
              className={`inline-flex items-center gap-2 px-5 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                isOver100
                  ? 'bg-[#cbd5e1] text-[#64748b] cursor-not-allowed'
                  : 'bg-[#0a6ed1] hover:bg-[#0854a0] text-white cursor-pointer'
              }`}
            >
              <FilePlus2 className="w-4 h-4" />
              <span>Save Purchase Order</span>
            </button>
          </div>
        </form>

        {/* Budget Check Panel */}
        <aside
          aria-label="Budget Check Panel"
          className="bg-white rounded-lg border border-[#d9e0e6] p-5 shadow-[0_1px_4px_rgba(29,45,62,0.06)] space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[#1d2d3e]">Budget Check</h2>
            <StatusPill
              label={isOver100 ? 'Over Budget' : isWarning90 ? 'Watch (>90%)' : 'Within Limit'}
              tone={isOver100 ? 'red' : isWarning90 ? 'orange' : 'green'}
            />
          </div>

          <div className="text-xs text-[#5b738b]">
            {budgetSummary?.costCentre.id} · {budgetSummary?.costCentre.name} ({budgetSummary?.costCentre.owner})
          </div>

          <dl className="space-y-2.5 text-sm border-t border-b border-[#edf1f5] py-3">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[#5b738b]">Annual Budget</dt>
              <dd className="font-mono tabular-nums font-medium text-[#1d2d3e]">
                {formatINR(annualBudget)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[#5b738b]">Actual + Committed</dt>
              <dd className="font-mono tabular-nums text-[#1d2d3e]">
                {formatINR(currentUsed)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[#5b738b]">This PO</dt>
              <dd className="font-mono tabular-nums font-semibold text-[#0a6ed1]">
                + {formatINR(netValue)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#edf1f5]">
              <dt className="font-medium text-[#1d2d3e]">Available After PO</dt>
              <dd
                className={`font-mono tabular-nums font-semibold ${
                  availableAfter < 0 ? 'text-[#bb0000]' : 'text-[#107e3e]'
                }`}
              >
                {formatINR(availableAfter)}
              </dd>
            </div>
          </dl>

          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-medium text-[#475569]">Projected Budget Used</span>
              <span
                className={`font-mono tabular-nums font-semibold ${
                  isOver100
                    ? 'text-[#bb0000]'
                    : isWarning90
                      ? 'text-[#b45309]'
                      : 'text-[#107e3e]'
                }`}
              >
                {pctAfter.toFixed(1)}%
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-[#e5eaef] overflow-hidden">
              <div
                className={`h-full transition-all duration-200 ${
                  isOver100
                    ? 'bg-[#bb0000]'
                    : isWarning90
                      ? 'bg-[#d97706]'
                      : 'bg-[#107e3e]'
                }`}
                style={{ width: `${Math.min(pctAfter, 100)}%` }}
              />
            </div>
          </div>

          {isOver100 && (
            <div role="alert" className="p-3 rounded-md bg-[#fdecec] border border-[#f4bcbc] text-xs text-[#bb0000] font-medium">
              Budget exceeded ({pctAfter.toFixed(1)}% &gt; 100%). Reduce quantity/price or select another Cost Centre to save.
            </div>
          )}

          {isWarning90 && (
            <div className="p-3 rounded-md bg-[#fef4e8] border border-[#f6d5a8] text-xs text-[#9a4406] font-medium">
              Warning: Projected usage is {pctAfter.toFixed(1)}% (between 90% and 100%). Saving will place this PO in Pending Approval.
            </div>
          )}
        </aside>
      </div>

      {/* Pending Approval Queue */}
      {pendingApprovals.length > 0 && (
        <section className="bg-white rounded-lg border border-[#f6d5a8] shadow-[0_1px_4px_rgba(29,45,62,0.06)] overflow-hidden">
          <div className="px-5 py-3.5 bg-[#fef9f2] border-b border-[#f6d5a8] flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#9a4406]">
              Pending Approval Queue ({pendingApprovals.length})
            </h2>
            <span className="text-xs text-[#b45309]">
              Budget usage &gt; 90% requires explicit approval before Goods Receipt
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#f5f7f9] text-[#475569] text-xs border-b border-[#dce2e8]">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">PO No.</th>
                  <th className="px-4 py-2.5 font-semibold">Supplier</th>
                  <th className="px-4 py-2.5 font-semibold">Cost Centre</th>
                  <th className="px-4 py-2.5 font-semibold">Description</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Net Value</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Decision</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf1f5]">
                {pendingApprovals.map((po) => {
                  const sup = state.suppliers.find((s) => s.id === po.supplierId);
                  const cc = state.costCentres.find((c) => c.id === po.costCentreId);
                  return (
                    <tr key={po.id}>
                      <td className="px-4 py-2.5 font-mono text-xs font-semibold text-[#0854a0]">
                        {po.poNumber}
                      </td>
                      <td className="px-4 py-2.5 text-[#1d2d3e]">{sup?.name}</td>
                      <td className="px-4 py-2.5 text-[#475569]">
                        {cc?.id} · {cc?.name}
                      </td>
                      <td className="px-4 py-2.5 text-[#475569]">{po.description}</td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums font-medium">
                        {formatINR(po.netValue)}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onApprovePO(po.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium bg-[#107e3e] hover:bg-[#0c6230] text-white cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Approve</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onRejectPO(po.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium bg-[#bb0000] hover:bg-[#960000] text-white cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Purchase Order Register */}
      <section className="bg-white rounded-lg border border-[#d9e0e6] shadow-[0_1px_4px_rgba(29,45,62,0.06)] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#e5eaef] flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#1d2d3e]">
            Purchase Order Register ({state.purchaseOrders.length})
          </h2>
          <span className="text-xs text-[#5b738b]">Latest orders first</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#f5f7f9] text-[#475569] text-xs border-b border-[#dce2e8]">
              <tr>
                <th className="px-4 py-2.5 font-semibold">PO No.</th>
                <th className="px-4 py-2.5 font-semibold">Supplier</th>
                <th className="px-4 py-2.5 font-semibold">Cost Centre</th>
                <th className="px-4 py-2.5 font-semibold">Description</th>
                <th className="px-4 py-2.5 font-semibold text-right">Qty (Recd)</th>
                <th className="px-4 py-2.5 font-semibold text-right">Net Value</th>
                <th className="px-4 py-2.5 font-semibold">Delivery</th>
                <th className="px-4 py-2.5 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#edf1f5]">
              {state.purchaseOrders.map((po) => {
                const sup = state.suppliers.find((s) => s.id === po.supplierId);
                const cc = state.costCentres.find((c) => c.id === po.costCentreId);
                return (
                  <tr key={po.id} className="hover:bg-[#f8fafc]">
                    <td className="px-4 py-2.5 font-mono text-xs font-semibold text-[#0854a0] whitespace-nowrap">
                      {po.poNumber}
                    </td>
                    <td className="px-4 py-2.5 text-[#1d2d3e] whitespace-nowrap">{sup?.name}</td>
                    <td className="px-4 py-2.5 text-xs text-[#475569] whitespace-nowrap">
                      {cc?.id} · {cc?.name}
                    </td>
                    <td className="px-4 py-2.5 text-[#475569] max-w-[240px] truncate">
                      {po.description}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#1d2d3e] whitespace-nowrap">
                      {po.quantity} ({po.receivedQty})
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums font-medium text-[#1d2d3e] whitespace-nowrap">
                      {formatINR(po.netValue)}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-[#5b738b] whitespace-nowrap">
                      {formatDisplayDate(po.deliveryDate)}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <StatusPill label={po.status} tone={getPOStatusTone(po.status)} />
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
