import { useState } from 'react';
import { ApAgeingReportView } from './components/ApAgeingReportView';
import { BudgetActualReportView } from './components/BudgetActualReportView';
import { CreatePOView } from './components/CreatePOView';
import { GoodsReceiptView } from './components/GoodsReceiptView';
import { HomeLaunchpad } from './components/HomeLaunchpad';
import { JournalEntriesView } from './components/JournalEntriesView';
import { MasterDataView } from './components/MasterDataView';
import { PaymentRunView } from './components/PaymentRunView';
import { Shell } from './components/Shell';
import { SupplierInvoiceView } from './components/SupplierInvoiceView';
import {
  addCostCentre,
  addGLAccount,
  addSupplier,
  approvePurchaseOrder,
  createPurchaseOrder,
  CreatePOInput,
  executePaymentRun,
  postGoodsReceipt,
  PostGoodsReceiptInput,
  postSupplierInvoice,
  PostSupplierInvoiceInput,
  rejectPurchaseOrder,
  releaseInvoiceBlock,
} from './p2p/engine';
import { formatINR } from './p2p/format';
import { createInitialState } from './p2p/seed';
import { AppState, CostCentre, GLAccount, ScreenId, Supplier } from './p2p/types';

export default function App() {
  const [state, setState] = useState<AppState>(() => createInitialState());
  const [activeScreen, setActiveScreen] = useState<ScreenId>('home');
  const [banner, setBanner] = useState<{
    tone: 'success' | 'warning' | 'error';
    message: string;
  } | null>(null);

  const handleNavigate = (screen: ScreenId) => {
    setActiveScreen(screen);
    setBanner(null);
  };

  const handleResetDemoData = () => {
    setState(createInitialState());
    setBanner({
      tone: 'success',
      message: 'Demo data reset to initial synthetic dataset (8 suppliers, 6 cost centres, 12 G/L accounts, 24 POs).',
    });
  };

  const handleAddSupplier = (input: Supplier) => {
    const res = addSupplier(state, input);
    if (res.ok && res.data) {
      setState(res.state);
      setBanner({
        tone: 'success',
        message: `Supplier ${res.data.id} (${res.data.name}) added to Vendor Master.`,
      });
    }
    return res;
  };

  const handleAddCostCentre = (input: CostCentre) => {
    const res = addCostCentre(state, input);
    if (res.ok && res.data) {
      setState(res.state);
      setBanner({
        tone: 'success',
        message: `Cost Centre ${res.data.id} (${res.data.name}) added.`,
      });
    }
    return res;
  };

  const handleAddGLAccount = (input: GLAccount) => {
    const res = addGLAccount(state, input);
    if (res.ok && res.data) {
      setState(res.state);
      setBanner({
        tone: 'success',
        message: `G/L Account ${res.data.code} (${res.data.name}) added.`,
      });
    }
    return res;
  };

  const handleCreatePO = (input: CreatePOInput) => {
    const res = createPurchaseOrder(state, input);
    if (res.ok && res.data) {
      setState(res.state);
      setBanner({
        tone: res.warning ? 'warning' : 'success',
        message:
          res.warning ||
          `Purchase Order ${res.data.poNumber} created with status "Ordered" (${formatINR(res.data.netValue)}).`,
      });
    }
    return res;
  };

  const handleApprovePO = (poId: string) => {
    const res = approvePurchaseOrder(state, poId);
    if (res.ok && res.data) {
      setState(res.state);
      setBanner({
        tone: 'success',
        message: `${res.data.poNumber} approved and moved to status "Ordered".`,
      });
    }
    return res;
  };

  const handleRejectPO = (poId: string) => {
    const res = rejectPurchaseOrder(state, poId);
    if (res.ok && res.data) {
      setState(res.state);
      setBanner({
        tone: 'warning',
        message: `${res.data.poNumber} rejected. Committed budget has been released.`,
      });
    }
    return res;
  };

  const handlePostGoodsReceipt = (input: PostGoodsReceiptInput) => {
    const res = postGoodsReceipt(state, input);
    if (res.ok && res.data) {
      setState(res.state);
      setBanner({
        tone: 'success',
        message: `Goods Receipt ${res.data.goodsReceipt.grNumber} posted (${formatINR(res.data.goodsReceipt.amount)}) · Journal ${res.data.journalEntry.docNumber} created.`,
      });
    }
    return res;
  };

  const handlePostInvoice = (input: PostSupplierInvoiceInput) => {
    const res = postSupplierInvoice(state, input);
    if (res.ok && res.data) {
      setState(res.state);
      setBanner({
        tone: res.warning ? 'warning' : 'success',
        message:
          res.warning ||
          `Supplier Invoice ${res.data.invoice.invoiceNumber} posted as "Open" (${formatINR(res.data.invoice.totalAmount)}) · Journal ${res.data.journalEntry.docNumber} created.`,
      });
    }
    return res;
  };

  const handleReleaseBlock = (invoiceId: string) => {
    const res = releaseInvoiceBlock(state, invoiceId);
    if (res.ok && res.data) {
      setState(res.state);
      setBanner({
        tone: 'success',
        message: `Block released on Invoice ${res.data.invoiceNumber}. Status is now "Open" and eligible for Payment Run.`,
      });
    }
    return res;
  };

  const handleExecutePaymentRun = (runDate: string) => {
    const res = executePaymentRun(state, runDate);
    if (res.ok && res.data) {
      setState(res.state);
      const total = res.data.payments.reduce((s, p) => s + p.amount, 0);
      setBanner({
        tone: 'success',
        message: `Payment Run completed: ${res.data.payments.length} invoice(s) paid totaling ${formatINR(total)}.`,
      });
    } else if (res.error) {
      setBanner({ tone: 'error', message: res.error });
    }
    return res;
  };

  return (
    <Shell
      activeScreen={activeScreen}
      onNavigate={handleNavigate}
      onResetDemoData={handleResetDemoData}
      banner={banner}
      onDismissBanner={() => setBanner(null)}
    >
      {activeScreen === 'home' && (
        <HomeLaunchpad state={state} onNavigate={handleNavigate} />
      )}
      {activeScreen === 'master-data' && (
        <MasterDataView
          state={state}
          onAddSupplier={handleAddSupplier}
          onAddCostCentre={handleAddCostCentre}
          onAddGLAccount={handleAddGLAccount}
        />
      )}
      {activeScreen === 'create-po' && (
        <CreatePOView
          state={state}
          onCreatePO={handleCreatePO}
          onApprovePO={handleApprovePO}
          onRejectPO={handleRejectPO}
        />
      )}
      {activeScreen === 'goods-receipt' && (
        <GoodsReceiptView
          state={state}
          onPostGoodsReceipt={handlePostGoodsReceipt}
        />
      )}
      {activeScreen === 'supplier-invoice' && (
        <SupplierInvoiceView
          state={state}
          onPostInvoice={handlePostInvoice}
          onReleaseBlock={handleReleaseBlock}
        />
      )}
      {activeScreen === 'payment-run' && (
        <PaymentRunView
          state={state}
          onExecutePaymentRun={handleExecutePaymentRun}
        />
      )}
      {activeScreen === 'journal-entries' && (
        <JournalEntriesView state={state} />
      )}
      {activeScreen === 'report-ap-ageing' && (
        <ApAgeingReportView state={state} />
      )}
      {activeScreen === 'report-budget-actual' && (
        <BudgetActualReportView state={state} />
      )}
    </Shell>
  );
}
