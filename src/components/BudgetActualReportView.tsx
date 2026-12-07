import React from 'react';
import { calculateAllCostCentreBudgets } from '../p2p/engine';
import { formatINR, round2 } from '../p2p/format';
import { AppState } from '../p2p/types';
import { getBudgetSignalTone, StatusPill } from './StatusPill';

interface BudgetActualReportViewProps {
  state: AppState;
}

export const BudgetActualReportView: React.FC<BudgetActualReportViewProps> = ({ state }) => {
  const summaries = calculateAllCostCentreBudgets(state);

  const totals = summaries.reduce(
    (acc, s) => ({
      budget: round2(acc.budget + s.costCentre.annualBudget),
      actual: round2(acc.actual + s.actual),
      committed: round2(acc.committed + s.committed),
      available: round2(acc.available + s.available),
    }),
    { budget: 0, actual: 0, committed: 0, available: 0 },
  );
  const totalPct =
    totals.budget > 0
      ? round2(((totals.actual + totals.committed) / totals.budget) * 100)
      : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-[#1d2d3e]">
          Report R2 · Budget vs Actual by Cost Centre
        </h1>
        <p className="text-sm text-[#5b738b] mt-0.5">
          Actual spend (posted Goods Receipts) plus Committed spend (open unreceived PO value) compared against annual budget.
        </p>
      </div>

      {/* Horizontal Bar Chart */}
      <section className="bg-white rounded-lg border border-[#d9e0e6] p-5 shadow-[0_1px_4px_rgba(29,45,62,0.06)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-[#1d2d3e]">
            Cost Centre Budget Utilization (Horizontal Bar Chart)
          </h2>
          <div className="flex items-center gap-4 text-xs text-[#475569]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-[#0a6ed1] inline-block" />
              Actual (GR)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-[#e9730c] inline-block" />
              Committed (Open PO)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-[#e5eaef] inline-block border border-[#cbd5e1]" />
              Available
            </span>
          </div>
        </div>

        <div data-testid="budget-horizontal-chart" className="space-y-4 pt-1">
          {summaries.map((item) => {
            const budget = item.costCentre.annualBudget || 1;
            const actualPct = Math.min(round2((item.actual / budget) * 100), 100);
            const committedPct = Math.min(
              round2((item.committed / budget) * 100),
              Math.max(0, 100 - actualPct),
            );
            return (
              <div key={item.costCentre.id} className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="font-medium text-[#1d2d3e]">
                    <span className="font-mono font-semibold text-[#0854a0] mr-1.5">
                      {item.costCentre.id}
                    </span>
                    {item.costCentre.name}
                    <span className="text-[#5b738b] ml-2">({item.costCentre.owner})</span>
                  </div>
                  <div className="flex items-center gap-3 font-mono tabular-nums">
                    <span className="text-[#475569]">
                      {formatINR(item.totalUsed)} / {formatINR(item.costCentre.annualBudget)}
                    </span>
                    <span className="font-semibold text-[#1d2d3e] w-14 text-right">
                      {item.percentUsed.toFixed(1)}%
                    </span>
                    <StatusPill label={item.signal} tone={getBudgetSignalTone(item.signal)} />
                  </div>
                </div>

                <div className="w-full h-5 rounded-md bg-[#eef2f6] border border-[#dce2e8] overflow-hidden flex">
                  {actualPct > 0 && (
                    <div
                      className="h-full bg-[#0a6ed1] transition-all duration-300"
                      style={{ width: `${actualPct}%` }}
                      title={`Actual: ${formatINR(item.actual)}`}
                    />
                  )}
                  {committedPct > 0 && (
                    <div
                      className="h-full bg-[#e9730c] transition-all duration-300"
                      style={{ width: `${committedPct}%` }}
                      title={`Committed: ${formatINR(item.committed)}`}
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Budget vs Actual Table */}
      <section className="bg-white rounded-lg border border-[#d9e0e6] shadow-[0_1px_4px_rgba(29,45,62,0.06)] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#e5eaef] flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[#1d2d3e]">
            Cost Centre Controlling Ledger
          </h2>
          <span className="text-xs text-[#5b738b]">
            &lt;75% On track · 75–90% Watch · &gt;90% Action
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#f5f7f9] text-[#475569] text-xs border-b border-[#dce2e8]">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Cost Centre</th>
                <th className="px-4 py-2.5 font-semibold">Owner</th>
                <th className="px-4 py-2.5 font-semibold text-right">Budget</th>
                <th className="px-4 py-2.5 font-semibold text-right">Actual (GR)</th>
                <th className="px-4 py-2.5 font-semibold text-right">Committed (PO)</th>
                <th className="px-4 py-2.5 font-semibold text-right">Available</th>
                <th className="px-4 py-2.5 font-semibold text-right">% Used</th>
                <th className="px-4 py-2.5 font-semibold">Signal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#edf1f5]">
              {summaries.map((item) => (
                <tr key={item.costCentre.id} className="hover:bg-[#f8fafc]">
                  <td className="px-4 py-2.5">
                    <span className="font-mono text-xs font-semibold text-[#0854a0] mr-2">
                      {item.costCentre.id}
                    </span>
                    <span className="font-medium text-[#1d2d3e]">{item.costCentre.name}</span>
                  </td>
                  <td className="px-4 py-2.5 text-[#475569]">{item.costCentre.owner}</td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                    {formatINR(item.costCentre.annualBudget)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#1d2d3e]">
                    {formatINR(item.actual)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#b45309]">
                    {formatINR(item.committed)}
                  </td>
                  <td
                    className={`px-4 py-2.5 text-right font-mono tabular-nums font-medium ${
                      item.available < 0 ? 'text-[#bb0000]' : 'text-[#107e3e]'
                    }`}
                  >
                    {formatINR(item.available)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums font-semibold">
                    {item.percentUsed.toFixed(1)}%
                  </td>
                  <td className="px-4 py-2.5">
                    <StatusPill label={item.signal} tone={getBudgetSignalTone(item.signal)} />
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-[#f5f7f9] border-t-2 border-[#cbd5e1] font-semibold text-sm">
              <tr>
                <td className="px-4 py-3 text-[#1d2d3e]" colSpan={2}>
                  Total Enterprise Budget
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums">
                  {formatINR(totals.budget)}
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums">
                  {formatINR(totals.actual)}
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums text-[#b45309]">
                  {formatINR(totals.committed)}
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums text-[#107e3e]">
                  {formatINR(totals.available)}
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums text-[#0854a0]">
                  {totalPct.toFixed(1)}%
                </td>
                <td className="px-4 py-3" />
              </tr>
            </tfoot>
          </table>
        </div>
      </section>
    </div>
  );
};
