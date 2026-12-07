export type ScreenId =
  | 'home'
  | 'master-data'
  | 'create-po'
  | 'goods-receipt'
  | 'supplier-invoice'
  | 'payment-run'
  | 'journal-entries'
  | 'report-ap-ageing'
  | 'report-budget-actual';

export type POStatus =
  | 'Ordered'
  | 'Partially Received'
  | 'Received'
  | 'Pending Approval'
  | 'Rejected'
  | 'Invoiced-Open'
  | 'Invoiced-Blocked'
  | 'Paid';

export type InvoiceStatus = 'Open' | 'Blocked' | 'Paid';

export type GLAccountType = 'Asset' | 'Liability' | 'Expense';

export type JournalEntryType =
  | 'Goods Receipt'
  | 'Supplier Invoice'
  | 'Payment';

export interface Supplier {
  id: string;
  name: string;
  city: string;
  gstin: string;
  paymentTermsDays: number;
}

export interface CostCentre {
  id: string;
  name: string;
  owner: string;
  annualBudget: number;
}

export interface GLAccount {
  code: string;
  name: string;
  type: GLAccountType;
}

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  supplierId: string;
  costCentreId: string;
  glAccountCode: string;
  description: string;
  quantity: number;
  unitPrice: number;
  netValue: number;
  orderDate: string;
  deliveryDate: string;
  receivedQty: number;
  invoicedQty: number;
  status: POStatus;
}

export interface GoodsReceipt {
  id: string;
  grNumber: string;
  poId: string;
  receiptDate: string;
  quantityReceived: number;
  amount: number;
}

export interface SupplierInvoice {
  id: string;
  invoiceNumber: string;
  poId: string;
  supplierId: string;
  invoiceDate: string;
  dueDate: string;
  quantity: number;
  unitPrice: number;
  netAmount: number;
  gstAmount: number;
  totalAmount: number;
  status: InvoiceStatus;
  blockReason?: string;
  paidDate?: string;
}

export interface Payment {
  id: string;
  paymentNumber: string;
  paymentDate: string;
  invoiceId: string;
  supplierId: string;
  amount: number;
}

export interface JournalLine {
  glAccountCode: string;
  debit: number;
  credit: number;
}

export interface JournalEntry {
  id: string;
  docNumber: string;
  postingDate: string;
  type: JournalEntryType;
  reference: string;
  lines: JournalLine[];
}

export interface AppState {
  referenceDate: string;
  suppliers: Supplier[];
  costCentres: CostCentre[];
  glAccounts: GLAccount[];
  purchaseOrders: PurchaseOrder[];
  goodsReceipts: GoodsReceipt[];
  invoices: SupplierInvoice[];
  payments: Payment[];
  journalEntries: JournalEntry[];
}

export interface ActionResult<T = void> {
  ok: boolean;
  error?: string;
  warning?: string;
  state: AppState;
  data?: T;
}

export type BudgetSignal = 'On track' | 'Watch' | 'Action';

export interface CostCentreBudgetSummary {
  costCentre: CostCentre;
  actual: number;
  committed: number;
  totalUsed: number;
  available: number;
  percentUsed: number;
  signal: BudgetSignal;
}

export interface ThreeWayMatchResult {
  poQty: number;
  grQtyAvailable: number;
  invoiceQty: number;
  poUnitPrice: number;
  grUnitPrice: number;
  invoiceUnitPrice: number;
  poNetValue: number;
  grNetValue: number;
  invoiceNetValue: number;
  gstAmount: number;
  totalAmount: number;
  qtyMatches: boolean;
  priceVariancePct: number;
  priceWithinTolerance: boolean;
  isBlocked: boolean;
  reasons: string[];
}

export interface PaymentProposal {
  proposed: SupplierInvoice[];
  excluded: Array<{
    invoice: SupplierInvoice;
    reason: 'Blocked' | 'Not due';
    detail: string;
  }>;
  totalProposedAmount: number;
}

export interface AgeingRow {
  supplier: Supplier;
  notDue: number;
  bucket0to30: number;
  bucket31to60: number;
  bucket61to90: number;
  bucket90Plus: number;
  total: number;
}

export interface AgeingReport {
  asOnDate: string;
  rows: AgeingRow[];
  totals: {
    notDue: number;
    bucket0to30: number;
    bucket31to60: number;
    bucket61to90: number;
    bucket90Plus: number;
    total: number;
  };
}

export interface DashboardMetrics {
  supplierCount: number;
  openPOCount: number;
  awaitingGRCount: number;
  blockedInvoiceCount: number;
  amountDueNext7Days: number;
  costCentresOver90Count: number;
}
