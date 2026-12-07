import React, { useState } from 'react';
import { calculateApAgeing } from '../p2p/engine';
import { formatDisplayDate, formatINR } from '../p2p/format';
import { AppState } from '../p2p/types';

interface ApAgeingReportViewProps {
  state: AppState;
}

export const ApAgeingReportView: React.FC<ApAgeingReportViewProps> = ({ state }) => {
  const [asOnDate, setAsOnDate] = useState(state.referenceDate);
  const report = calculateApAgeing(state, asOnDate);

  const buckets = [
    { key: 'notDue', label: 'Not due', value: report.totals.notDue, color: 'bg-[#0a6ed1]' },
    { key: '0-30', label: '0–30 days', value: report.totals.bucket0to30, color: 'bg-[#107e3e]' },
    { key: '31-60', label: '31–60 days', value: report.totals.bucket31to60, color: 'bg-[#d97706]' },
    { key: '61-90', label: '61–90 days', value: report.totals.bucket61to90, color: 'bg-[#ea580c]' },
    { key: '90+', label: '90+ days', value: report.totals.bucket90Plus, color: 'bg-[#bb0000]' },
  ];

  const maxBucketValue = Math.max(...buckets.map((b) => b.value), 1);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-[#1d2d3e]">
            Report R1 · Accounts Payable Ageing
          </h1>
          <p className="text-sm text-[#5b738b] mt-0.5">
            Unpaid supplier invoices (Open & Blocked) grouped by days past due as of selected date.
          </p>
        </div>

        <div className="bg-white p-3 rounded-lg border border-[#d9e0e6] shadow-[0_1px_3px_rgba(29,45,62,0.05)] flex items-center gap-3">
          <label htmlFor="ageing-as-on" className="text-xs font-medium text-[#475569] whitespace-nowrap">
            As-on Date
          </label>
          <input
            id="ageing-as-on"
            type="date"
            value={asOnDate}
            onChange={(e) => setAsOnDate(e.target.value)}
            className="px-3 py-1.5 text-sm border border-[#cbd5e1] rounded-md focus:outline-none focus:border-[#0a6ed1]"
          />
        </div>
      </div>

      {/* Bar Chart */}
      <section className="bg-white rounded-lg border border-[#d9e0e6] p-5 shadow-[0_1px_4px_rgba(29,45,62,0.06)]">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="text-sm font-semibold text-[#1d2d3e]">
            AP Ageing Distribution ({formatDisplayDate(asOnDate)})
          </h2>
          <span className="text-xs font-mono tabular-nums font-semibold text-[#1d2d3e]">
            Total Unpaid: {formatINR(report.totals.total)}
          </span>
        </div>

        <div
          data-testid="ap-ageing-chart"
          className="grid grid-cols-5 gap-3 sm:gap-6 items-end h-56 pt-8 pb-2 px-2 border-b border-[#dce2e8]"
        >
          {buckets.map((bucket) => {
            const pctHeight = Math.round((bucket.value / maxBucketValue) * 100);
            return (
              <div key={bucket.key} className="flex flex-col items-center justify-end h-full gap-2">
                <span className="text-[11px] sm:text-xs font-mono tabular-nums font-semibold text-[#1d2d3e] text-center">
                  {formatINR(bucket.value)}
                </span>
                <div className="w-full max-w-[68px] flex-1 flex items-end bg-[#f5f7f9] rounded-t-md overflow-hidden">
                  <div
                    className={`w-full rounded-t-md transition-all duration-300 ${bucket.color}`}
                    style={{ height: `${bucket.value > 0 ? Math.max(pctHeight, 6) : 0}%` }}
                    title={`${bucket.label}: ${formatINR(bucket.value)}`}
                  />
                </div>
              </div>
            );
          })}
        </div>
        <div className="grid grid-cols-5 gap-3 sm:gap-6 pt-2 px-2 text-center">
          {buckets.map((bucket) => (
            <div key={bucket.key} className="text-xs font-medium text-[#475569]">
              {bucket.label}
            </div>
          ))}
        </div>
      </section>

      {/* Supplier Ageing Matrix */}
      <section className="bg-white rounded-lg border border-[#d9e0e6] shadow-[0_1px_4px_rgba(29,45,62,0.06)] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#e5eaef] flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#1d2d3e]">
            Supplier Ageing Breakdown ({report.rows.length} suppliers with open balance)
          </h2>
          <span className="text-xs text-[#5b738b]">All amounts in INR (₹)</span>
        </div>

        {report.rows.length === 0 ? (
          <p className="p-6 text-sm text-[#5b738b]">
            No unpaid invoices exist on or before {formatDisplayDate(asOnDate)}.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#f5f7f9] text-[#475569] text-xs border-b border-[#dce2e8]">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Supplier</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Not due</th>
                  <th className="px-4 py-2.5 font-semibold text-right">0–30 days</th>
                  <th className="px-4 py-2.5 font-semibold text-right">31–60 days</th>
                  <th className="px-4 py-2.5 font-semibold text-right">61–90 days</th>
                  <th className="px-4 py-2.5 font-semibold text-right">90+ days</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Total Open</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf1f5]">
                {report.rows.map((row) => (
                  <tr key={row.supplier.id} className="hover:bg-[#f8fafc]">
                    <td className="px-4 py-2.5">
                      <span className="font-mono text-xs font-semibold text-[#0854a0] mr-2">
                        {row.supplier.id}
                      </span>
                      <span className="font-medium text-[#1d2d3e]">{row.supplier.name}</span>
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#1d2d3e]">
                      {row.notDue > 0 ? formatINR(row.notDue) : '—'}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#1d2d3e]">
                      {row.bucket0to30 > 0 ? formatINR(row.bucket0to30) : '—'}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#1d2d3e]">
                      {row.bucket31to60 > 0 ? formatINR(row.bucket31to60) : '—'}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#1d2d3e]">
                      {row.bucket61to90 > 0 ? formatINR(row.bucket61to90) : '—'}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#bb0000] font-medium">
                      {row.bucket90Plus > 0 ? formatINR(row.bucket90Plus) : '—'}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums font-semibold text-[#1d2d3e]">
                      {formatINR(row.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-[#f5f7f9] border-t-2 border-[#cbd5e1] font-semibold text-sm">
                <tr>
                  <td className="px-4 py-3 text-[#1d2d3e]">Totals</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-[#1d2d3e]">
                    {formatINR(report.totals.notDue)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-[#1d2d3e]">
                    {formatINR(report.totals.bucket0to30)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-[#1d2d3e]">
                    {formatINR(report.totals.bucket31to60)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-[#1d2d3e]">
                    {formatINR(report.totals.bucket61to90)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-[#bb0000]">
                    {formatINR(report.totals.bucket90Plus)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-[#0854a0]">
                    {formatINR(report.totals.total)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
