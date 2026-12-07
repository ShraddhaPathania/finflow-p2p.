import React, { useState } from 'react';
import { CreditCard } from 'lucide-react';
import { proposePayments } from '../p2p/engine';
import { addDays, formatDisplayDate, formatINR } from '../p2p/format';
import { ActionResult, AppState, JournalEntry, Payment } from '../p2p/types';
import { StatusPill } from './StatusPill';

interface PaymentRunViewProps {
  state: AppState;
  onExecutePaymentRun: (
    runDate: string,
  ) => ActionResult<{ payments: Payment[]; journalEntries: JournalEntry[] }>;
}

export const PaymentRunView: React.FC<PaymentRunViewProps> = ({
  state,
  onExecutePaymentRun,
}) => {
  const [runDate, setRunDate] = useState(state.referenceDate);
  const proposal = proposePayments(state, runDate);
  const cutoffDate = addDays(runDate, 7);

  const handleExecute = () => {
    onExecutePaymentRun(runDate);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-[#1d2d3e]">Automatic Payment Run (F110)</h1>
          <p className="text-sm text-[#5b738b] mt-0.5">
            Proposes Open invoices with due date ≤ run date + 7 days. Posts Dr 210000 Trade Payables / Cr 120000 Bank-HDFC.
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-3 bg-white p-3 rounded-lg border border-[#d9e0e6] shadow-[0_1px_3px_rgba(29,45,62,0.05)]">
          <div>
            <label htmlFor="pay-run-date" className="block text-xs font-medium text-[#475569] mb-1">
              Payment Run Date
            </label>
            <input
              id="pay-run-date"
              type="date"
              value={runDate}
              onChange={(e) => setRunDate(e.target.value)}
              className="px-3 py-1.5 text-sm border border-[#cbd5e1] rounded-md focus:outline-none focus:border-[#0a6ed1]"
            />
          </div>
          <div className="text-xs text-[#5b738b] pb-2 px-1">
            Due cutoff: <strong className="text-[#1d2d3e]">{formatDisplayDate(cutoffDate)}</strong>
          </div>
          <button
            type="button"
            disabled={proposal.proposed.length === 0}
            onClick={handleExecute}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
              proposal.proposed.length === 0
                ? 'bg-[#cbd5e1] text-[#64748b] cursor-not-allowed'
                : 'bg-[#0a6ed1] hover:bg-[#0854a0] text-white cursor-pointer'
            }`}
          >
            <CreditCard className="w-4 h-4" />
            <span>Execute payment ({formatINR(proposal.totalProposedAmount)})</span>
          </button>
        </div>
      </div>

      {/* Proposed Invoices */}
      <section className="bg-white rounded-lg border border-[#d9e0e6] shadow-[0_1px_4px_rgba(29,45,62,0.06)] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#e5eaef] flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#1d2d3e]">
            Proposed Payments ({proposal.proposed.length} invoices)
          </h2>
          <span className="text-sm font-mono tabular-nums font-semibold text-[#107e3e]">
            Total: {formatINR(proposal.totalProposedAmount)}
          </span>
        </div>

        {proposal.proposed.length === 0 ? (
          <p className="p-6 text-sm text-[#5b738b]">
            No Open invoices are due on or before {formatDisplayDate(cutoffDate)}. Try advancing the run date or releasing blocked invoices.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#f5f7f9] text-[#475569] text-xs border-b border-[#dce2e8]">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Invoice No.</th>
                  <th className="px-4 py-2.5 font-semibold">Supplier</th>
                  <th className="px-4 py-2.5 font-semibold">Invoice Date</th>
                  <th className="px-4 py-2.5 font-semibold">Due Date</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Amount</th>
                  <th className="px-4 py-2.5 font-semibold">Proposal Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf1f5]">
                {proposal.proposed.map((inv) => {
                  const sup = state.suppliers.find((s) => s.id === inv.supplierId);
                  return (
                    <tr key={inv.id} className="hover:bg-[#f8fafc]">
                      <td className="px-4 py-2.5 font-mono text-xs font-semibold text-[#0854a0]">
                        {inv.invoiceNumber}
                      </td>
                      <td className="px-4 py-2.5 text-[#1d2d3e]">{sup?.name}</td>
                      <td className="px-4 py-2.5 text-xs text-[#5b738b]">
                        {formatDisplayDate(inv.invoiceDate)}
                      </td>
                      <td className="px-4 py-2.5 text-xs font-medium text-[#1d2d3e]">
                        {formatDisplayDate(inv.dueDate)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums font-semibold">
                        {formatINR(inv.totalAmount)}
                      </td>
                      <td className="px-4 py-2.5">
                        <StatusPill label="Proposed" tone="green" />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Excluded Items */}
      <section className="bg-white rounded-lg border border-[#d9e0e6] shadow-[0_1px_4px_rgba(29,45,62,0.06)] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#e5eaef] flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#1d2d3e]">
            Excluded Open Items ({proposal.excluded.length})
          </h2>
          <span className="text-xs text-[#5b738b]">Blocked or Not due within +7 days</span>
        </div>

        {proposal.excluded.length === 0 ? (
          <p className="p-6 text-sm text-[#5b738b]">No excluded unpaid invoices.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#f5f7f9] text-[#475569] text-xs border-b border-[#dce2e8]">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Invoice No.</th>
                  <th className="px-4 py-2.5 font-semibold">Supplier</th>
                  <th className="px-4 py-2.5 font-semibold">Due Date</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Amount</th>
                  <th className="px-4 py-2.5 font-semibold">Exclusion Reason</th>
                  <th className="px-4 py-2.5 font-semibold">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf1f5]">
                {proposal.excluded.map(({ invoice, reason, detail }) => {
                  const sup = state.suppliers.find((s) => s.id === invoice.supplierId);
                  return (
                    <tr key={invoice.id} className="hover:bg-[#f8fafc]">
                      <td className="px-4 py-2.5 font-mono text-xs font-semibold text-[#0854a0]">
                        {invoice.invoiceNumber}
                      </td>
                      <td className="px-4 py-2.5 text-[#1d2d3e]">{sup?.name}</td>
                      <td className="px-4 py-2.5 text-xs text-[#5b738b]">
                        {formatDisplayDate(invoice.dueDate)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                        {formatINR(invoice.totalAmount)}
                      </td>
                      <td className="px-4 py-2.5">
                        <StatusPill
                          label={reason}
                          tone={reason === 'Blocked' ? 'red' : 'orange'}
                        />
                      </td>
                      <td className="px-4 py-2.5 text-xs text-[#5b738b]">{detail}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Executed Payment History */}
      <section className="bg-white rounded-lg border border-[#d9e0e6] shadow-[0_1px_4px_rgba(29,45,62,0.06)] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#e5eaef] flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#1d2d3e]">
            Cleared Payments History ({state.payments.length})
          </h2>
          <span className="text-xs text-[#5b738b]">Bank-HDFC (120000) disbursements</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#f5f7f9] text-[#475569] text-xs border-b border-[#dce2e8]">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Payment Doc</th>
                <th className="px-4 py-2.5 font-semibold">Payment Date</th>
                <th className="px-4 py-2.5 font-semibold">Invoice No.</th>
                <th className="px-4 py-2.5 font-semibold">Supplier</th>
                <th className="px-4 py-2.5 font-semibold text-right">Amount Paid</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#edf1f5]">
              {state.payments.map((pay) => {
                const inv = state.invoices.find((i) => i.id === pay.invoiceId);
                const sup = state.suppliers.find((s) => s.id === pay.supplierId);
                return (
                  <tr key={pay.id} className="hover:bg-[#f8fafc]">
                    <td className="px-4 py-2.5 font-mono text-xs font-semibold text-[#0854a0]">
                      {pay.paymentNumber}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-[#5b738b]">
                      {formatDisplayDate(pay.paymentDate)}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs text-[#1d2d3e]">
                      {inv?.invoiceNumber}
                    </td>
                    <td className="px-4 py-2.5 text-[#1d2d3e]">{sup?.name}</td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums font-medium">
                      {formatINR(pay.amount)}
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
