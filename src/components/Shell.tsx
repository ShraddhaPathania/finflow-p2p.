import React, { useState } from 'react';
import {
  BarChart3,
  BookOpen,
  CreditCard,
  Database,
  FilePlus2,
  Home,
  Menu,
  PackageCheck,
  PieChart,
  ReceiptText,
  RotateCcw,
  X,
} from 'lucide-react';
import { ScreenId } from '../p2p/types';

interface NavItem {
  id: ScreenId;
  label: string;
  section: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'home', label: 'Home Launchpad', section: 'Overview', icon: Home },
  { id: 'master-data', label: 'Master Data', section: 'Foundation', icon: Database },
  { id: 'create-po', label: 'Create Purchase Order', section: 'Transactions', icon: FilePlus2 },
  { id: 'goods-receipt', label: 'Post Goods Receipt', section: 'Transactions', icon: PackageCheck },
  { id: 'supplier-invoice', label: 'Supplier Invoice', section: 'Transactions', icon: ReceiptText },
  { id: 'payment-run', label: 'Payment Run', section: 'Transactions', icon: CreditCard },
  { id: 'journal-entries', label: 'Journal Entries', section: 'General Ledger', icon: BookOpen },
  { id: 'report-ap-ageing', label: 'R1 · AP Ageing', section: 'Reports', icon: BarChart3 },
  { id: 'report-budget-actual', label: 'R2 · Budget vs Actual', section: 'Reports', icon: PieChart },
];

interface ShellProps {
  activeScreen: ScreenId;
  onNavigate: (screen: ScreenId) => void;
  onResetDemoData: () => void;
  banner: { tone: 'success' | 'warning' | 'error'; message: string } | null;
  onDismissBanner: () => void;
  children: React.ReactNode;
}

export const Shell: React.FC<ShellProps> = ({
  activeScreen,
  onNavigate,
  onResetDemoData,
  banner,
  onDismissBanner,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const sections = ['Overview', 'Foundation', 'Transactions', 'General Ledger', 'Reports'];
  const currentItem = NAV_ITEMS.find((item) => item.id === activeScreen);

  const handleSelect = (screen: ScreenId) => {
    onNavigate(screen);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f6f7] text-[#1d2d3e]">
      {/* SAP Fiori Dark Blue Top Shell Bar */}
      <header className="sticky top-0 z-30 h-13 bg-[#354a5f] text-white border-b border-[#28394a] px-2.5 sm:px-4 lg:px-6 flex items-center justify-between gap-1.5 sm:gap-4 shadow-sm">
        <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="lg:hidden p-1.5 rounded hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <button
            type="button"
            onClick={() => handleSelect('home')}
            className="flex items-center gap-1.5 sm:gap-2 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white rounded px-0.5 py-0.5 cursor-pointer"
          >
            <span className="inline-flex items-center justify-center w-6 h-6 sm:w-7 sm:h-7 rounded bg-[#0a6ed1] text-white font-display font-bold text-xs sm:text-sm tracking-tight shadow-inner">
              FF
            </span>
            <span className="font-display font-semibold text-sm sm:text-base tracking-tight text-white">
              FinFlow
            </span>
          </button>

          <span className="hidden md:inline-block text-white/40" aria-hidden="true">
            |
          </span>
          <span className="hidden md:inline-block text-xs text-slate-200 truncate">
            FinFlow P2P – Procure-to-Pay Finance
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <span className="inline-flex items-center px-1.5 sm:px-2.5 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-xs font-medium bg-[#fff3e0] text-[#b45309] border border-[#f6c478] whitespace-nowrap shrink-0">
            Simulation · synthetic data
          </span>

          <button
            type="button"
            onClick={onResetDemoData}
            aria-label="Reset demo data"
            className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1 sm:py-1.5 rounded text-[11px] sm:text-xs font-medium bg-white/12 hover:bg-white/20 text-white border border-white/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-white"
          >
            <RotateCcw className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            <span className="hidden sm:inline">Reset demo data</span>
            <span className="sm:hidden">Reset</span>
          </button>
        </div>
      </header>

      <div className="flex-1 flex relative">
        {/* Left Navigation Rail (Desktop) */}
        <aside className="hidden lg:flex lg:w-64 lg:flex-col bg-white border-r border-[#dce2e8] shrink-0">
          <nav aria-label="Main P2P Navigation" className="p-3 space-y-5 flex-1 overflow-y-auto">
            {sections.map((section) => {
              const items = NAV_ITEMS.filter((i) => i.section === section);
              return (
                <div key={section}>
                  <p className="px-3 mb-1.5 text-[11px] font-semibold tracking-wider uppercase text-[#5b738b]">
                    {section}
                  </p>
                  <ul className="space-y-0.5">
                    {items.map((item) => {
                      const Icon = item.icon;
                      const active = activeScreen === item.id;
                      return (
                        <li key={item.id}>
                          <button
                            type="button"
                            onClick={() => handleSelect(item.id)}
                            aria-current={active ? 'page' : undefined}
                            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-colors text-left cursor-pointer whitespace-nowrap ${
                              active
                                ? 'bg-[#ebf3fc] text-[#0854a0] font-semibold'
                                : 'text-[#32465a] hover:bg-[#f0f3f6] font-normal'
                            }`}
                          >
                            <Icon
                              className={`w-4 h-4 shrink-0 ${
                                active ? 'text-[#0a6ed1]' : 'text-[#5b738b]'
                              }`}
                            />
                            <span className="truncate">{item.label}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </nav>
        </aside>

        {/* Mobile Drawer Navigation */}
        {mobileMenuOpen && (
          <div className="lg:hidden fixed inset-0 top-13 z-40 flex">
            <div
              className="fixed inset-0 top-13 bg-slate-900/40"
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
            />
            <nav
              aria-label="Mobile P2P Navigation"
              className="relative w-72 max-w-[85vw] bg-white border-r border-[#dce2e8] p-3 space-y-4 overflow-y-auto shadow-xl z-50"
            >
              {sections.map((section) => {
                const items = NAV_ITEMS.filter((i) => i.section === section);
                return (
                  <div key={section}>
                    <p className="px-3 mb-1.5 text-[11px] font-semibold tracking-wider uppercase text-[#5b738b]">
                      {section}
                    </p>
                    <ul className="space-y-0.5">
                      {items.map((item) => {
                        const Icon = item.icon;
                        const active = activeScreen === item.id;
                        return (
                          <li key={item.id}>
                            <button
                              type="button"
                              onClick={() => handleSelect(item.id)}
                              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-md text-sm text-left cursor-pointer ${
                                active
                                  ? 'bg-[#ebf3fc] text-[#0854a0] font-semibold'
                                  : 'text-[#32465a] hover:bg-[#f0f3f6]'
                              }`}
                            >
                              <Icon className="w-4 h-4 shrink-0" />
                              <span>{item.label}</span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}
            </nav>
          </div>
        )}

        {/* Main Workspace Content */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Sub-header / Context Bar */}
          <div className="bg-white border-b border-[#dce2e8] px-4 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm min-w-0">
              <button
                type="button"
                onClick={() => handleSelect('home')}
                className="text-[#0a6ed1] hover:underline font-medium whitespace-nowrap cursor-pointer"
              >
                FinFlow Launchpad
              </button>
              {activeScreen !== 'home' && currentItem && (
                <>
                  <span className="text-[#8396a8]" aria-hidden="true">
                    /
                  </span>
                  <span className="font-semibold text-[#1d2d3e] truncate">
                    {currentItem.label}
                  </span>
                </>
              )}
            </div>
            <div className="text-xs text-[#5b738b] whitespace-nowrap">
              SAP S/4HANA FICO Simulation · Currency: INR (₹)
            </div>
          </div>

          <main className="flex-1 p-4 lg:p-8 max-w-[1360px] w-full mx-auto space-y-6">
            {banner && (
              <div
                role={banner.tone === 'error' ? 'alert' : 'status'}
                className={`flex items-start justify-between gap-3 px-4 py-3 rounded-lg border text-sm ${
                  banner.tone === 'success'
                    ? 'bg-[#ebf5ee] border-[#b7dfc5] text-[#107e3e]'
                    : banner.tone === 'warning'
                      ? 'bg-[#fef4e8] border-[#f6d5a8] text-[#9a4406]'
                      : 'bg-[#fdecec] border-[#f4bcbc] text-[#bb0000]'
                }`}
              >
                <span className="font-medium">{banner.message}</span>
                <button
                  type="button"
                  onClick={onDismissBanner}
                  aria-label="Dismiss notification"
                  className="text-current opacity-70 hover:opacity-100 p-0.5 cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {children}
          </main>

          {/* Mandatory Footer */}
          <footer className="bg-white border-t border-[#dce2e8] px-4 lg:px-8 py-3.5 text-xs text-[#5b738b] flex flex-wrap items-center justify-between gap-2">
            <span>
              Educational prototype inspired by SAP S/4HANA Finance. Not affiliated with SAP SE.
            </span>
            <span className="text-[#788fa6]">
              Simulation · synthetic data
            </span>
          </footer>
        </div>
      </div>
    </div>
  );
};
