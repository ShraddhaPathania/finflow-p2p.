import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { formatINR } from '../p2p/format';
import { AppState, CostCentre, GLAccount, GLAccountType, Supplier } from '../p2p/types';
import { StatusPill } from './StatusPill';

interface MasterDataViewProps {
  state: AppState;
  onAddSupplier: (s: Supplier) => { ok: boolean; error?: string };
  onAddCostCentre: (c: CostCentre) => { ok: boolean; error?: string };
  onAddGLAccount: (g: GLAccount) => { ok: boolean; error?: string };
}

type TabKey = 'suppliers' | 'cost-centres' | 'gl-accounts';

export const MasterDataView: React.FC<MasterDataViewProps> = ({
  state,
  onAddSupplier,
  onAddCostCentre,
  onAddGLAccount,
}) => {
  const [activeTab, setActiveTab] = useState<TabKey>('suppliers');
  const [formError, setFormError] = useState<string | null>(null);

  // Supplier form state
  const [supId, setSupId] = useState('');
  const [supName, setSupName] = useState('');
  const [supCity, setSupCity] = useState('');
  const [supGstin, setSupGstin] = useState('');
  const [supTerms, setSupTerms] = useState('30');

  // Cost Centre form state
  const [ccId, setCcId] = useState('');
  const [ccName, setCcName] = useState('');
  const [ccOwner, setCcOwner] = useState('');
  const [ccBudget, setCcBudget] = useState('');

  // G/L Account form state
  const [glCode, setGlCode] = useState('');
  const [glName, setGlName] = useState('');
  const [glType, setGlType] = useState<GLAccountType>('Expense');

  const switchTab = (tab: TabKey) => {
    setActiveTab(tab);
    setFormError(null);
  };

  const handleSupplierSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const res = onAddSupplier({
      id: supId,
      name: supName,
      city: supCity,
      gstin: supGstin,
      paymentTermsDays: Number(supTerms),
    });
    if (!res.ok) {
      setFormError(res.error || 'Could not add supplier.');
      return;
    }
    setSupId('');
    setSupName('');
    setSupCity('');
    setSupGstin('');
    setSupTerms('30');
  };

  const handleCostCentreSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const res = onAddCostCentre({
      id: ccId,
      name: ccName,
      owner: ccOwner,
      annualBudget: Number(ccBudget),
    });
    if (!res.ok) {
      setFormError(res.error || 'Could not add cost centre.');
      return;
    }
    setCcId('');
    setCcName('');
    setCcOwner('');
    setCcBudget('');
  };

  const handleGLSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const res = onAddGLAccount({
      code: glCode,
      name: glName,
      type: glType,
    });
    if (!res.ok) {
      setFormError(res.error || 'Could not add G/L account.');
      return;
    }
    setGlCode('');
    setGlName('');
    setGlType('Expense');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-[#1d2d3e]">Master Data Management</h1>
          <p className="text-sm text-[#5b738b] mt-0.5">
            Maintain Suppliers, Cost Centres, and General Ledger Accounts used across Procure-to-Pay postings.
          </p>
        </div>

        {/* Segmented Tab Controls */}
        <div role="tablist" aria-label="Master data categories" className="inline-flex bg-[#e5eaef] p-1 rounded-lg gap-1">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'suppliers'}
            onClick={() => switchTab('suppliers')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'suppliers'
                ? 'bg-white text-[#0854a0] shadow-xs'
                : 'text-[#475569] hover:text-[#1d2d3e]'
            }`}
          >
            Suppliers ({state.suppliers.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'cost-centres'}
            onClick={() => switchTab('cost-centres')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'cost-centres'
                ? 'bg-white text-[#0854a0] shadow-xs'
                : 'text-[#475569] hover:text-[#1d2d3e]'
            }`}
          >
            Cost Centres ({state.costCentres.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'gl-accounts'}
            onClick={() => switchTab('gl-accounts')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'gl-accounts'
                ? 'bg-white text-[#0854a0] shadow-xs'
                : 'text-[#475569] hover:text-[#1d2d3e]'
            }`}
          >
            G/L Accounts ({state.glAccounts.length})
          </button>
        </div>
      </div>

      {formError && (
        <div role="alert" className="px-4 py-3 rounded-lg bg-[#fdecec] border border-[#f4bcbc] text-[#bb0000] text-sm font-medium">
          {formError}
        </div>
      )}

      {activeTab === 'suppliers' && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 items-start">
          <div className="xl:col-span-2 bg-white rounded-lg border border-[#d9e0e6] shadow-[0_1px_4px_rgba(29,45,62,0.06)] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#e5eaef] flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#1d2d3e]">Vendor Master Directory</h2>
              <span className="text-xs text-[#5b738b] tabular-nums">{state.suppliers.length} records</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#f5f7f9] text-[#475569] text-xs border-b border-[#dce2e8]">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">ID</th>
                    <th className="px-4 py-2.5 font-semibold">Supplier Name</th>
                    <th className="px-4 py-2.5 font-semibold">City</th>
                    <th className="px-4 py-2.5 font-semibold">GSTIN</th>
                    <th className="px-4 py-2.5 font-semibold text-right">Payment Terms</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#edf1f5]">
                  {state.suppliers.map((s) => (
                    <tr key={s.id} className="hover:bg-[#f8fafc]">
                      <td className="px-4 py-2.5 font-mono text-xs font-semibold text-[#0854a0]">{s.id}</td>
                      <td className="px-4 py-2.5 font-medium text-[#1d2d3e]">{s.name}</td>
                      <td className="px-4 py-2.5 text-[#475569]">{s.city}</td>
                      <td className="px-4 py-2.5 font-mono text-xs text-[#475569]">{s.gstin}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-[#1d2d3e]">
                        Net {s.paymentTermsDays}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <form
            onSubmit={handleSupplierSubmit}
            noValidate
            className="bg-white rounded-lg border border-[#d9e0e6] p-5 shadow-[0_1px_4px_rgba(29,45,62,0.06)] space-y-4"
          >
            <h2 className="text-sm font-semibold text-[#1d2d3e]">Add Supplier</h2>
            <div>
              <label htmlFor="sup-id" className="block text-xs font-medium text-[#475569] mb-1">
                Supplier ID *
              </label>
              <input
                id="sup-id"
                type="text"
                value={supId}
                onChange={(e) => setSupId(e.target.value)}
                placeholder="e.g. S009"
                className="w-full px-3 py-2 text-sm border border-[#cbd5e1] rounded-md focus:outline-none focus:border-[#0a6ed1]"
              />
            </div>
            <div>
              <label htmlFor="sup-name" className="block text-xs font-medium text-[#475569] mb-1">
                Supplier Name *
              </label>
              <input
                id="sup-name"
                type="text"
                value={supName}
                onChange={(e) => setSupName(e.target.value)}
                placeholder="e.g. Kaveri Packaging Pvt Ltd"
                className="w-full px-3 py-2 text-sm border border-[#cbd5e1] rounded-md focus:outline-none focus:border-[#0a6ed1]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="sup-city" className="block text-xs font-medium text-[#475569] mb-1">
                  City *
                </label>
                <input
                  id="sup-city"
                  type="text"
                  value={supCity}
                  onChange={(e) => setSupCity(e.target.value)}
                  placeholder="e.g. Pune"
                  className="w-full px-3 py-2 text-sm border border-[#cbd5e1] rounded-md focus:outline-none focus:border-[#0a6ed1]"
                />
              </div>
              <div>
                <label htmlFor="sup-terms" className="block text-xs font-medium text-[#475569] mb-1">
                  Terms (Days) *
                </label>
                <input
                  id="sup-terms"
                  type="number"
                  min={0}
                  max={365}
                  value={supTerms}
                  onChange={(e) => setSupTerms(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#cbd5e1] rounded-md focus:outline-none focus:border-[#0a6ed1] tabular-nums"
                />
              </div>
            </div>
            <div>
              <label htmlFor="sup-gstin" className="block text-xs font-medium text-[#475569] mb-1">
                GSTIN *
              </label>
              <input
                id="sup-gstin"
                type="text"
                value={supGstin}
                onChange={(e) => setSupGstin(e.target.value)}
                placeholder="e.g. 27AAACK1111A1Z5"
                className="w-full px-3 py-2 text-sm font-mono border border-[#cbd5e1] rounded-md focus:outline-none focus:border-[#0a6ed1]"
              />
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-md bg-[#0a6ed1] hover:bg-[#0854a0] text-white text-sm font-medium transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Supplier</span>
            </button>
          </form>
        </div>
      )}

      {activeTab === 'cost-centres' && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 items-start">
          <div className="xl:col-span-2 bg-white rounded-lg border border-[#d9e0e6] shadow-[0_1px_4px_rgba(29,45,62,0.06)] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#e5eaef] flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#1d2d3e]">Cost Centre Hierarchy</h2>
              <span className="text-xs text-[#5b738b] tabular-nums">{state.costCentres.length} records</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#f5f7f9] text-[#475569] text-xs border-b border-[#dce2e8]">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">Cost Centre</th>
                    <th className="px-4 py-2.5 font-semibold">Department</th>
                    <th className="px-4 py-2.5 font-semibold">Owner</th>
                    <th className="px-4 py-2.5 font-semibold text-right">Annual Budget</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#edf1f5]">
                  {state.costCentres.map((c) => (
                    <tr key={c.id} className="hover:bg-[#f8fafc]">
                      <td className="px-4 py-2.5 font-mono text-xs font-semibold text-[#0854a0]">{c.id}</td>
                      <td className="px-4 py-2.5 font-medium text-[#1d2d3e]">{c.name}</td>
                      <td className="px-4 py-2.5 text-[#475569]">{c.owner}</td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#1d2d3e]">
                        {formatINR(c.annualBudget)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <form
            onSubmit={handleCostCentreSubmit}
            noValidate
            className="bg-white rounded-lg border border-[#d9e0e6] p-5 shadow-[0_1px_4px_rgba(29,45,62,0.06)] space-y-4"
          >
            <h2 className="text-sm font-semibold text-[#1d2d3e]">Add Cost Centre</h2>
            <div>
              <label htmlFor="cc-id" className="block text-xs font-medium text-[#475569] mb-1">
                Cost Centre ID *
              </label>
              <input
                id="cc-id"
                type="text"
                value={ccId}
                onChange={(e) => setCcId(e.target.value)}
                placeholder="e.g. CC700"
                className="w-full px-3 py-2 text-sm border border-[#cbd5e1] rounded-md focus:outline-none focus:border-[#0a6ed1]"
              />
            </div>
            <div>
              <label htmlFor="cc-name" className="block text-xs font-medium text-[#475569] mb-1">
                Department Name *
              </label>
              <input
                id="cc-name"
                type="text"
                value={ccName}
                onChange={(e) => setCcName(e.target.value)}
                placeholder="e.g. R&D"
                className="w-full px-3 py-2 text-sm border border-[#cbd5e1] rounded-md focus:outline-none focus:border-[#0a6ed1]"
              />
            </div>
            <div>
              <label htmlFor="cc-owner" className="block text-xs font-medium text-[#475569] mb-1">
                Budget Owner *
              </label>
              <input
                id="cc-owner"
                type="text"
                value={ccOwner}
                onChange={(e) => setCcOwner(e.target.value)}
                placeholder="e.g. K. Sharma"
                className="w-full px-3 py-2 text-sm border border-[#cbd5e1] rounded-md focus:outline-none focus:border-[#0a6ed1]"
              />
            </div>
            <div>
              <label htmlFor="cc-budget" className="block text-xs font-medium text-[#475569] mb-1">
                Annual Budget (₹) *
              </label>
              <input
                id="cc-budget"
                type="number"
                min={1}
                value={ccBudget}
                onChange={(e) => setCcBudget(e.target.value)}
                placeholder="e.g. 450000"
                className="w-full px-3 py-2 text-sm border border-[#cbd5e1] rounded-md focus:outline-none focus:border-[#0a6ed1] tabular-nums"
              />
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-md bg-[#0a6ed1] hover:bg-[#0854a0] text-white text-sm font-medium transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Cost Centre</span>
            </button>
          </form>
        </div>
      )}

      {activeTab === 'gl-accounts' && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 items-start">
          <div className="xl:col-span-2 bg-white rounded-lg border border-[#d9e0e6] shadow-[0_1px_4px_rgba(29,45,62,0.06)] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#e5eaef] flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#1d2d3e]">Chart of Accounts (G/L)</h2>
              <span className="text-xs text-[#5b738b] tabular-nums">{state.glAccounts.length} accounts</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#f5f7f9] text-[#475569] text-xs border-b border-[#dce2e8]">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">G/L Code</th>
                    <th className="px-4 py-2.5 font-semibold">Account Description</th>
                    <th className="px-4 py-2.5 font-semibold">Account Type</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#edf1f5]">
                  {state.glAccounts.map((g) => (
                    <tr key={g.code} className="hover:bg-[#f8fafc]">
                      <td className="px-4 py-2.5 font-mono text-xs font-semibold text-[#0854a0]">{g.code}</td>
                      <td className="px-4 py-2.5 font-medium text-[#1d2d3e]">{g.name}</td>
                      <td className="px-4 py-2.5">
                        <StatusPill
                          label={g.type}
                          tone={
                            g.type === 'Asset'
                              ? 'blue'
                              : g.type === 'Liability'
                                ? 'orange'
                                : 'slate'
                          }
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <form
            onSubmit={handleGLSubmit}
            noValidate
            className="bg-white rounded-lg border border-[#d9e0e6] p-5 shadow-[0_1px_4px_rgba(29,45,62,0.06)] space-y-4"
          >
            <h2 className="text-sm font-semibold text-[#1d2d3e]">Add G/L Account</h2>
            <div>
              <label htmlFor="gl-code" className="block text-xs font-medium text-[#475569] mb-1">
                G/L Account Code *
              </label>
              <input
                id="gl-code"
                type="text"
                value={glCode}
                onChange={(e) => setGlCode(e.target.value)}
                placeholder="e.g. 610800"
                className="w-full px-3 py-2 text-sm font-mono border border-[#cbd5e1] rounded-md focus:outline-none focus:border-[#0a6ed1]"
              />
            </div>
            <div>
              <label htmlFor="gl-name" className="block text-xs font-medium text-[#475569] mb-1">
                Account Name *
              </label>
              <input
                id="gl-name"
                type="text"
                value={glName}
                onChange={(e) => setGlName(e.target.value)}
                placeholder="e.g. Legal & Advisory"
                className="w-full px-3 py-2 text-sm border border-[#cbd5e1] rounded-md focus:outline-none focus:border-[#0a6ed1]"
              />
            </div>
            <div>
              <label htmlFor="gl-type" className="block text-xs font-medium text-[#475569] mb-1">
                Account Type *
              </label>
              <select
                id="gl-type"
                value={glType}
                onChange={(e) => setGlType(e.target.value as GLAccountType)}
                className="w-full px-3 py-2 text-sm border border-[#cbd5e1] rounded-md bg-white focus:outline-none focus:border-[#0a6ed1]"
              >
                <option value="Expense">Expense</option>
                <option value="Asset">Asset</option>
                <option value="Liability">Liability</option>
              </select>
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-md bg-[#0a6ed1] hover:bg-[#0854a0] text-white text-sm font-medium transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add G/L Account</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
