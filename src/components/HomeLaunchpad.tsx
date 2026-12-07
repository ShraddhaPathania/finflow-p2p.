import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  BookOpen,
  Building2,
  CalendarClock,
  CreditCard,
  Database,
  FilePlus2,
  FileWarning,
  PackageCheck,
  PieChart,
  ReceiptText,
  ShoppingCart,
} from 'lucide-react';
import { calculateAllCostCentreBudgets, calculateDashboardMetrics } from '../p2p/engine';
import { formatINR } from '../p2p/format';
import { AppState, ScreenId } from '../p2p/types';
import { StatusPill } from './StatusPill';

interface HomeLaunchpadProps {
  state: AppState;
  onNavigate: (screen: ScreenId) => void;
}

export const HomeLaunchpad: React.FC<HomeLaunchpadProps> = ({ state, onNavigate }) => {
  const metrics = calculateDashboardMetrics(state);
  const budgets = calculateAllCostCentreBudgets(state);
  const ccOver90 = budgets.filter((b) => b.percentUsed > 90);
  const blockedInvoices = state.invoices.filter((i) => i.status === 'Blocked');

  const kpiTiles: Array<{
    id: string;
    title: string;
    subtitle: string;
    value: string;
    unit: string;
    targetScreen: ScreenId;
    tone: 'blue' | 'orange' | 'red' | 'green';
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: 'tile-suppliers',
      title: 'Suppliers',
      subtitle: 'Active vendor master records',
      value: String(metrics.supplierCount),
      unit: 'Vendors',
      targetScreen: 'master-data',
      tone: 'blue',
      icon: Building2,
    },
    {
      id: 'tile-open-pos',
      title: 'Open POs',
      subtitle: 'Active procurement documents',
      value: String(metrics.openPOCount),
      unit: 'In pipeline',
      targetScreen: 'create-po',
      tone: 'blue',
      icon: ShoppingCart,
    },
    {
      id: 'tile-awaiting-gr',
      title: 'POs Awaiting Goods Receipt',
      subtitle: 'Ordered & partial deliveries',
      value: String(metrics.awaitingGRCount),
      unit: 'Pending GR',
      targetScreen: 'goods-receipt',
      tone: metrics.awaitingGRCount > 0 ? 'orange' : 'green',
      icon: PackageCheck,
    },
    {
      id: 'tile-blocked-invoices',
      title: 'Blocked Invoices',
      subtitle: '3-way match exceptions',
      value: String(metrics.blockedInvoiceCount),
      unit: 'Require release',
      targetScreen: 'supplier-invoice',
      tone: metrics.blockedInvoiceCount > 0 ? 'red' : 'green',
      icon: FileWarning,
    },
    {
      id: 'tile-due-7-days',
      title: 'Amount Due in Next 7 Days',
      subtitle: 'Open invoices eligible for payment',
      value: formatINR(metrics.amountDueNext7Days),
      unit: 'Payable now',
      targetScreen: 'payment-run',
      tone: metrics.amountDueNext7Days > 0 ? 'orange' : 'green',
      icon: CalendarClock,
    },
    {
      id: 'tile-cc-over-90',
      title: 'Cost Centres Over 90%',
      subtitle: 'Action threshold exceeded',
      value: String(metrics.costCentresOver90Count),
      unit: 'Budget alert',
      targetScreen: 'report-budget-actual',
      tone: metrics.costCentresOver90Count > 0 ? 'red' : 'green',
      icon: AlertTriangle,
    },
  ];

  const appTiles: Array<{
    screen: ScreenId;
    title: string;
    subtitle: string;
    tag: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      screen: 'master-data',
      title: 'Master Data',
      subtitle: 'Manage Suppliers, Cost Centres & G/L Accounts',
      tag: 'Foundation',
      icon: Database,
    },
    {
      screen: 'create-po',
      title: 'Create Purchase Order',
      subtitle: 'Raise PO with live cost centre budget check',
      tag: 'ME21N',
      icon: FilePlus2,
    },
    {
      screen: 'goods-receipt',
      title: 'Post Goods Receipt',
      subtitle: 'Record partial or full receipt & GR/IR accrual',
      tag: 'MIGO',
      icon: PackageCheck,
    },
    {
      screen: 'supplier-invoice',
      title: 'Supplier Invoice',
      subtitle: '3-way match (PO vs GR vs Invoice) & GST 18%',
      tag: 'MIRO',
      icon: ReceiptText,
    },
    {
      screen: 'payment-run',
      title: 'Payment Run',
      subtitle: 'Propose due open items & clear Bank-HDFC',
      tag: 'F110',
      icon: CreditCard,
    },
    {
      screen: 'journal-entries',
      title: 'Journal Entries',
      subtitle: 'Inspect G/L postings & verify Debits = Credits',
      tag: 'FB03',
      icon: BookOpen,
    },
    {
      screen: 'report-ap-ageing',
      title: 'R1 · AP Ageing Report',
      subtitle: 'Unpaid vendor balances across 5 ageing buckets',
      tag: 'Analytics',
      icon: BarChart3,
    },
    {
      screen: 'report-budget-actual',
      title: 'R2 · Budget vs Actual',
      subtitle: 'Actual GR, committed PO & budget signals',
      tag: 'Controlling',
      icon: PieChart,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#1d2d3e] tracking-tight">
            Procure-to-Pay Finance Launchpad
          </h1>
          <p className="text-sm text-[#5b738b] mt-1">
            Live SAP S/4HANA Finance simulation across Master Data, Purchasing, 3-Way Match, Payments, and Reporting.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('create-po')}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#0a6ed1] hover:bg-[#0854a0] text-white text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <FilePlus2 className="w-4 h-4" />
          <span>New Purchase Order</span>
        </button>
      </div>

      {/* Live KPI Tiles Grid */}
      <section aria-label="Live P2P KPI Tiles">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {kpiTiles.map((tile) => {
            const Icon = tile.icon;
            const valueColor =
              tile.tone === 'red'
                ? 'text-[#bb0000]'
                : tile.tone === 'orange'
                  ? 'text-[#b45309]'
                  : tile.tone === 'green'
                    ? 'text-[#107e3e]'
                    : 'text-[#0a6ed1]';

            return (
              <button
                key={tile.id}
                type="button"
                data-testid={tile.id}
                onClick={() => onNavigate(tile.targetScreen)}
                className="group text-left bg-white rounded-lg border border-[#d9e0e6] p-5 shadow-[0_1px_4px_rgba(29,45,62,0.06)] hover:border-[#0a6ed1] hover:shadow-[0_4px_12px_rgba(10,110,209,0.10)] transition-all cursor-pointer flex flex-col justify-between min-h-[144px]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold text-[#1d2d3e] group-hover:text-[#0854a0]">
                      {tile.title}
                    </h2>
                    <p className="text-xs text-[#5b738b] mt-0.5">{tile.subtitle}</p>
                  </div>
                  <span className="p-2 rounded-md bg-[#f5f7f9] text-[#5b738b] group-hover:bg-[#ebf3fc] group-hover:text-[#0a6ed1] transition-colors shrink-0">
                    <Icon className="w-4 h-4" />
                  </span>
                </div>

                <div className="mt-4 flex items-baseline justify-between gap-2">
                  <span className={`text-2xl font-bold font-mono tabular-nums ${valueColor}`}>
                    {tile.value}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[#5b738b] group-hover:text-[#0a6ed1]">
                    <span>{tile.unit}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Fiori Application Navigation Tiles */}
      <section aria-label="P2P Modules">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-semibold text-[#1d2d3e]">
            P2P Process & Analytics Apps
          </h2>
          <span className="text-xs text-[#5b738b]">
            Click any tile to launch module
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {appTiles.map((app) => {
            const Icon = app.icon;
            return (
              <button
                key={app.screen}
                type="button"
                onClick={() => onNavigate(app.screen)}
                className="text-left bg-white rounded-lg border border-[#d9e0e6] p-4 shadow-[0_1px_3px_rgba(29,45,62,0.05)] hover:border-[#0a6ed1] hover:bg-[#fafcfe] transition-all cursor-pointer flex flex-col justify-between gap-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <Icon className="w-5 h-5 text-[#0a6ed1]" />
                  <span className="text-[11px] font-mono text-[#5b738b]">
                    {app.tag}
                  </span>
                </div>
                <div>
                  <div className="text-sm font-semibold text-[#1d2d3e]">
                    {app.title}
                  </div>
                  <p className="text-xs text-[#5b738b] mt-1 leading-relaxed">
                    {app.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Exception Watchlist */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="bg-white rounded-lg border border-[#d9e0e6] p-5 shadow-[0_1px_4px_rgba(29,45,62,0.06)]">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-sm font-semibold text-[#1d2d3e]">
              Blocked Supplier Invoices ({blockedInvoices.length})
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('supplier-invoice')}
              className="text-xs font-medium text-[#0a6ed1] hover:underline cursor-pointer"
            >
              Review & release
            </button>
          </div>
          {blockedInvoices.length === 0 ? (
            <p className="text-xs text-[#5b738b] py-4">
              No blocked invoices. All posted invoices passed 3-way match or were released.
            </p>
          ) : (
            <div className="divide-y divide-[#edf1f5]">
              {blockedInvoices.map((inv) => {
                const supplier = state.suppliers.find((s) => s.id === inv.supplierId);
                return (
                  <div key={inv.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#1d2d3e] font-mono">
                        {inv.invoiceNumber} · {supplier?.name}
                      </div>
                      <div className="text-xs text-[#5b738b] truncate">
                        {inv.blockReason}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-mono tabular-nums font-medium text-[#1d2d3e]">
                        {formatINR(inv.totalAmount)}
                      </span>
                      <StatusPill label="Blocked" tone="red" />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="bg-white rounded-lg border border-[#d9e0e6] p-5 shadow-[0_1px_4px_rgba(29,45,62,0.06)]">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-sm font-semibold text-[#1d2d3e]">
              Cost Centre Budget Alerts ({ccOver90.length} over 90%)
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('report-budget-actual')}
              className="text-xs font-medium text-[#0a6ed1] hover:underline cursor-pointer"
            >
              Open R2 Report
            </button>
          </div>
          <div className="divide-y divide-[#edf1f5]">
            {budgets
              .slice()
              .sort((a, b) => b.percentUsed - a.percentUsed)
              .slice(0, 4)
              .map((b) => (
                <div key={b.costCentre.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#1d2d3e]">
                      {b.costCentre.id} · {b.costCentre.name}
                    </div>
                    <div className="text-xs text-[#5b738b] tabular-nums">
                      Used {formatINR(b.totalUsed)} of {formatINR(b.costCentre.annualBudget)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="text-xs font-mono tabular-nums font-semibold text-[#1d2d3e]">
                      {b.percentUsed.toFixed(1)}%
                    </span>
                    <StatusPill
                      label={b.signal}
                      tone={
                        b.signal === 'Action'
                          ? 'red'
                          : b.signal === 'Watch'
                            ? 'orange'
                            : 'green'
                      }
                    />
                  </div>
                </div>
              ))}
          </div>
        </section>
      </div>
    </div>
  );
};
