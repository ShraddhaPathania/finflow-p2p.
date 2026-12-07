import React, { useMemo, useState } from 'react';
import { calculateTrialBalance } from '../p2p/engine';
import { formatDisplayDate, formatINR } from '../p2p/format';
import { AppState, JournalEntryType } from '../p2p/types';
import { StatusPill } from './StatusPill';

interface JournalEntriesViewProps {
  state: AppState;
}

export const JournalEntriesView: React.FC<JournalEntriesViewProps> = ({ state }) => {
  const [typeFilter, setTypeFilter] = useState<'ALL' | JournalEntryType>('ALL');
  const [search, setSearch] = useState('');

  const trialBalance = calculateTrialBalance(state);
  const glByCode = useMemo(
    () => new Map(state.glAccounts.map((g) => [g.code, g])),
    [state.glAccounts],
  );

  const filteredEntries = state.journalEntries.filter((je) => {
    if (typeFilter !== 'ALL' && je.type !== typeFilter) return false;
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      je.docNumber.toLowerCase().includes(q) ||
      je.reference.toLowerCase().includes(q) ||
      je.lines.some((l) => {
        const name = glByCode.get(l.glAccountCode)?.name.toLowerCase() ?? '';
        return l.glAccountCode.toLowerCase().includes(q) || name.includes(q);
      })
    );
  });

  const rows = filteredEntries.flatMap((je) =>
    je.lines.map((line, idx) => ({
      key: `${je.id}-${idx}`,
      docNumber: je.docNumber,
      postingDate: je.postingDate,
      type: je.type,
      reference: je.reference,
      glCode: line.glAccountCode,
      glName: glByCode.get(line.glAccountCode)?.name ?? 'Unknown G/L',
      debit: line.debit,
      credit: line.credit,
      isFirstLine: idx === 0,
    })),
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-[#1d2d3e]">General Ledger Journal Entries (FB03)</h1>
          <p className="text-sm text-[#5b738b] mt-0.5">
            Complete audit trail of Goods Receipts, Supplier Invoices, and Payment postings.
          </p>
        </div>

        {/* Trial Balance Check Bar */}
        <div
          data-testid="trial-balance-check"
          className="bg-white rounded-lg border border-[#d9e0e6] px-4 py-2.5 shadow-[0_1px_3px_rgba(29,45,62,0.05)] flex flex-wrap items-center gap-5 text-xs"
        >
          <div>
            <span className="text-[#5b738b] block">Total Debits</span>
            <span className="font-mono tabular-nums font-semibold text-sm text-[#1d2d3e]">
              {formatINR(trialBalance.totalDebits)}
            </span>
          </div>
          <div>
            <span className="text-[#5b738b] block">Total Credits</span>
            <span className="font-mono tabular-nums font-semibold text-sm text-[#1d2d3e]">
              {formatINR(trialBalance.totalCredits)}
            </span>
          </div>
          <div>
            <span className="text-[#5b738b] block">Variance</span>
            <span className="font-mono tabular-nums font-semibold text-sm text-[#1d2d3e]">
              {formatINR(trialBalance.difference)}
            </span>
          </div>
          <StatusPill
            label={trialBalance.isBalanced ? 'Debits = Credits' : 'Out of Balance'}
            tone={trialBalance.isBalanced ? 'green' : 'red'}
          />
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg border border-[#d9e0e6] p-3.5 shadow-[0_1px_3px_rgba(29,45,62,0.05)] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 bg-[#e5eaef] p-1 rounded-lg">
          {(['ALL', 'Goods Receipt', 'Supplier Invoice', 'Payment'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                typeFilter === t
                  ? 'bg-white text-[#0854a0] shadow-xs'
                  : 'text-[#475569] hover:text-[#1d2d3e]'
              }`}
            >
              {t === 'ALL' ? `All (${state.journalEntries.length})` : t}
            </button>
          ))}
        </div>

        <div className="w-full sm:w-72">
          <label htmlFor="je-search" className="sr-only">
            Search journal entries
          </label>
          <input
            id="je-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search doc no., reference, G/L..."
            className="w-full px-3 py-1.5 text-sm border border-[#cbd5e1] rounded-md focus:outline-none focus:border-[#0a6ed1]"
          />
        </div>
      </div>

      <section className="bg-white rounded-lg border border-[#d9e0e6] shadow-[0_1px_4px_rgba(29,45,62,0.06)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#f5f7f9] text-[#475569] text-xs border-b border-[#dce2e8]">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Doc No.</th>
                <th className="px-4 py-2.5 font-semibold">Date</th>
                <th className="px-4 py-2.5 font-semibold">Type</th>
                <th className="px-4 py-2.5 font-semibold">G/L Account</th>
                <th className="px-4 py-2.5 font-semibold text-right">Debit (₹)</th>
                <th className="px-4 py-2.5 font-semibold text-right">Credit (₹)</th>
                <th className="px-4 py-2.5 font-semibold">Reference</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#edf1f5]">
              {rows.map((r) => (
                <tr
                  key={r.key}
                  className={r.isFirstLine ? 'bg-white hover:bg-[#f8fafc]' : 'bg-[#fafbfc] hover:bg-[#f4f7fa]'}
                >
                  <td className="px-4 py-2 font-mono text-xs font-semibold text-[#0854a0]">
                    {r.isFirstLine ? r.docNumber : ''}
                  </td>
                  <td className="px-4 py-2 text-xs text-[#5b738b] whitespace-nowrap">
                    {r.isFirstLine ? formatDisplayDate(r.postingDate) : ''}
                  </td>
                  <td className="px-4 py-2">
                    {r.isFirstLine ? (
                      <StatusPill
                        label={r.type}
                        tone={
                          r.type === 'Goods Receipt'
                            ? 'blue'
                            : r.type === 'Supplier Invoice'
                              ? 'orange'
                              : 'green'
                        }
                      />
                    ) : null}
                  </td>
                  <td className="px-4 py-2 text-xs text-[#1d2d3e]">
                    <span className="font-mono font-medium text-[#475569]">{r.glCode}</span> · {r.glName}
                  </td>
                  <td className="px-4 py-2 text-right font-mono tabular-nums text-[#1d2d3e]">
                    {r.debit > 0 ? formatINR(r.debit) : '—'}
                  </td>
                  <td className="px-4 py-2 text-right font-mono tabular-nums text-[#1d2d3e]">
                    {r.credit > 0 ? formatINR(r.credit) : '—'}
                  </td>
                  <td className="px-4 py-2 text-xs font-mono text-[#5b738b]">
                    {r.isFirstLine ? r.reference : ''}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
