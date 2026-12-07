import { addDays, diffDays, formatDisplayDate, formatINR, round2 } from './format';
import {
  ActionResult,
  AgeingReport,
  AgeingRow,
  AppState,
  BudgetSignal,
  CostCentre,
  CostCentreBudgetSummary,
  DashboardMetrics,
  GLAccount,
  GoodsReceipt,
  JournalEntry,
  Payment,
  PaymentProposal,
  PurchaseOrder,
  Supplier,
  SupplierInvoice,
  ThreeWayMatchResult,
} from './types';

function nextSeqNumber(items: Array<{ id: string }>, prefix: string, start = 1001, pad = 4): string {
  const maxNum = items.reduce((max, item) => {
    const match = item.id.match(/(\d+)$/);
    const n = match ? Number(match[1]) : 0;
    return n > max ? n : max;
  }, start - 1);
  return `${prefix}-${String(maxNum + 1).padStart(pad, '0')}`;
}

export function getBudgetSignal(percentUsed: number): BudgetSignal {
  if (percentUsed > 90) return 'Action';
  if (percentUsed >= 75) return 'Watch';
  return 'On track';
}

export function calculateCostCentreBudget(
  state: AppState,
  costCentreId: string,
): CostCentreBudgetSummary | null {
  const costCentre = state.costCentres.find((c) => c.id === costCentreId);
  if (!costCentre) return null;

  const poById = new Map(state.purchaseOrders.map((po) => [po.id, po]));

  let actual = 0;
  for (const gr of state.goodsReceipts) {
    const po = poById.get(gr.poId);
    if (po && po.costCentreId === costCentreId) {
      actual = round2(actual + gr.amount);
    }
  }

  let committed = 0;
  for (const po of state.purchaseOrders) {
    if (po.costCentreId !== costCentreId) continue;
    if (
      po.status === 'Ordered' ||
      po.status === 'Partially Received' ||
      po.status === 'Pending Approval'
    ) {
      const openQty = Math.max(0, round2(po.quantity - po.receivedQty));
      committed = round2(committed + round2(openQty * po.unitPrice));
    }
  }

  const totalUsed = round2(actual + committed);
  const available = round2(costCentre.annualBudget - totalUsed);
  const percentUsed =
    costCentre.annualBudget > 0
      ? round2((totalUsed / costCentre.annualBudget) * 100)
      : 0;

  return {
    costCentre,
    actual,
    committed,
    totalUsed,
    available,
    percentUsed,
    signal: getBudgetSignal(percentUsed),
  };
}

export function calculateAllCostCentreBudgets(
  state: AppState,
): CostCentreBudgetSummary[] {
  return state.costCentres
    .map((cc) => calculateCostCentreBudget(state, cc.id))
    .filter((item): item is CostCentreBudgetSummary => item !== null);
}

export function addSupplier(
  state: AppState,
  input: Supplier,
): ActionResult<Supplier> {
  const id = input.id.trim().toUpperCase();
  const name = input.name.trim();
  const city = input.city.trim();
  const gstin = input.gstin.trim().toUpperCase();
  const paymentTermsDays = Number(input.paymentTermsDays);

  if (!id || !name || !city || !gstin) {
    return { ok: false, error: 'All supplier fields (ID, Name, City, GSTIN) are mandatory.', state };
  }
  if (!Number.isFinite(paymentTermsDays) || paymentTermsDays < 0 || paymentTermsDays > 365) {
    return { ok: false, error: 'Payment terms must be between 0 and 365 days.', state };
  }
  if (state.suppliers.some((s) => s.id.toUpperCase() === id)) {
    return { ok: false, error: `Supplier ID "${id}" already exists. ID must be unique.`, state };
  }

  const created: Supplier = { id, name, city, gstin, paymentTermsDays };
  return {
    ok: true,
    state: { ...state, suppliers: [...state.suppliers, created] },
    data: created,
  };
}

export function addCostCentre(
  state: AppState,
  input: CostCentre,
): ActionResult<CostCentre> {
  const id = input.id.trim().toUpperCase();
  const name = input.name.trim();
  const owner = input.owner.trim();
  const annualBudget = round2(Number(input.annualBudget));

  if (!id || !name || !owner) {
    return { ok: false, error: 'All cost centre fields (ID, Name, Owner) are mandatory.', state };
  }
  if (!Number.isFinite(annualBudget) || annualBudget <= 0) {
    return { ok: false, error: 'Annual budget must be a positive amount.', state };
  }
  if (state.costCentres.some((c) => c.id.toUpperCase() === id)) {
    return { ok: false, error: `Cost Centre ID "${id}" already exists. ID must be unique.`, state };
  }

  const created: CostCentre = { id, name, owner, annualBudget };
  return {
    ok: true,
    state: { ...state, costCentres: [...state.costCentres, created] },
    data: created,
  };
}

export function addGLAccount(
  state: AppState,
  input: GLAccount,
): ActionResult<GLAccount> {
  const code = input.code.trim();
  const name = input.name.trim();
  const type = input.type;

  if (!code || !name || !type) {
    return { ok: false, error: 'All G/L account fields (Code, Name, Type) are mandatory.', state };
  }
  if (state.glAccounts.some((g) => g.code.toLowerCase() === code.toLowerCase())) {
    return { ok: false, error: `G/L Account "${code}" already exists. Code must be unique.`, state };
  }

  const created: GLAccount = { code, name, type };
  return {
    ok: true,
    state: { ...state, glAccounts: [...state.glAccounts, created] },
    data: created,
  };
}

export interface CreatePOInput {
  supplierId: string;
  costCentreId: string;
  glAccountCode: string;
  description: string;
  quantity: number;
  unitPrice: number;
  orderDate?: string;
  deliveryDate: string;
}

export function createPurchaseOrder(
  state: AppState,
  input: CreatePOInput,
): ActionResult<PurchaseOrder> {
  const description = input.description.trim();
  const quantity = Number(input.quantity);
  const unitPrice = round2(Number(input.unitPrice));
  const orderDate = input.orderDate || state.referenceDate;

  if (!input.supplierId || !input.costCentreId || !input.glAccountCode || !description || !input.deliveryDate) {
    return { ok: false, error: 'Please complete all mandatory Purchase Order fields.', state };
  }
  if (!Number.isFinite(quantity) || quantity <= 0) {
    return { ok: false, error: 'Quantity must be greater than zero.', state };
  }
  if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
    return { ok: false, error: 'Unit price must be greater than zero.', state };
  }

  const supplier = state.suppliers.find((s) => s.id === input.supplierId);
  const gl = state.glAccounts.find((g) => g.code === input.glAccountCode);
  const budget = calculateCostCentreBudget(state, input.costCentreId);

  if (!supplier || !gl || !budget) {
    return { ok: false, error: 'Invalid supplier, cost centre, or G/L account selected.', state };
  }

  const netValue = round2(quantity * unitPrice);
  const totalAfter = round2(budget.totalUsed + netValue);
  const pctAfter =
    budget.costCentre.annualBudget > 0
      ? round2((totalAfter / budget.costCentre.annualBudget) * 100)
      : 999;

  if (pctAfter > 100) {
    return {
      ok: false,
      error: `Budget exceeded for ${budget.costCentre.id} ${budget.costCentre.name} (${pctAfter.toFixed(1)}% used after PO; exceeds 100% cap by ${formatINR(totalAfter - budget.costCentre.annualBudget)}). Saving is blocked.`,
      state,
    };
  }

  const status = pctAfter > 90 ? 'Pending Approval' : 'Ordered';
  const poNumber = nextSeqNumber(state.purchaseOrders, 'PO', 4501, 4);

  const created: PurchaseOrder = {
    id: poNumber,
    poNumber,
    supplierId: input.supplierId,
    costCentreId: input.costCentreId,
    glAccountCode: input.glAccountCode,
    description,
    quantity,
    unitPrice,
    netValue,
    orderDate,
    deliveryDate: input.deliveryDate,
    receivedQty: 0,
    invoicedQty: 0,
    status,
  };

  const nextState: AppState = {
    ...state,
    purchaseOrders: [created, ...state.purchaseOrders],
  };

  if (status === 'Pending Approval') {
    return {
      ok: true,
      warning: `${poNumber} saved as "Pending Approval" because cost centre usage reaches ${pctAfter.toFixed(1)}% (>90% threshold). Approve or reject below.`,
      state: nextState,
      data: created,
    };
  }

  return {
    ok: true,
    state: nextState,
    data: created,
  };
}

export function approvePurchaseOrder(
  state: AppState,
  poId: string,
): ActionResult<PurchaseOrder> {
  const po = state.purchaseOrders.find((p) => p.id === poId);
  if (!po) return { ok: false, error: 'Purchase Order not found.', state };
  if (po.status !== 'Pending Approval') {
    return { ok: false, error: 'Only Pending Approval purchase orders can be approved.', state };
  }

  const updated: PurchaseOrder = { ...po, status: 'Ordered' };
  return {
    ok: true,
    state: {
      ...state,
      purchaseOrders: state.purchaseOrders.map((p) => (p.id === poId ? updated : p)),
    },
    data: updated,
  };
}

export function rejectPurchaseOrder(
  state: AppState,
  poId: string,
): ActionResult<PurchaseOrder> {
  const po = state.purchaseOrders.find((p) => p.id === poId);
  if (!po) return { ok: false, error: 'Purchase Order not found.', state };
  if (po.status !== 'Pending Approval') {
    return { ok: false, error: 'Only Pending Approval purchase orders can be rejected.', state };
  }

  const updated: PurchaseOrder = { ...po, status: 'Rejected' };
  return {
    ok: true,
    state: {
      ...state,
      purchaseOrders: state.purchaseOrders.map((p) => (p.id === poId ? updated : p)),
    },
    data: updated,
  };
}

export interface PostGoodsReceiptInput {
  poId: string;
  quantityReceived: number;
  receiptDate: string;
}

export function postGoodsReceipt(
  state: AppState,
  input: PostGoodsReceiptInput,
): ActionResult<{ goodsReceipt: GoodsReceipt; journalEntry: JournalEntry }> {
  const po = state.purchaseOrders.find((p) => p.id === input.poId);
  if (!po) return { ok: false, error: 'Select a valid Purchase Order.', state };

  if (po.status !== 'Ordered' && po.status !== 'Partially Received') {
    return {
      ok: false,
      error: `PO ${po.poNumber} has status "${po.status}" and is not open for goods receipt.`,
      state,
    };
  }

  const qty = Number(input.quantityReceived);
  const openQty = round2(po.quantity - po.receivedQty);

  if (!input.receiptDate) {
    return { ok: false, error: 'Receipt date is mandatory.', state };
  }
  if (!Number.isFinite(qty) || qty <= 0) {
    return { ok: false, error: 'Quantity received must be greater than zero.', state };
  }
  if (qty > openQty + 0.0001) {
    return {
      ok: false,
      error: `Quantity received (${qty}) cannot exceed open PO quantity (${openQty}).`,
      state,
    };
  }

  const grNumber = nextSeqNumber(state.goodsReceipts, 'GR', 5001, 4);
  const jeNumber = nextSeqNumber(state.journalEntries, 'JE', 10001, 5);
  const amount = round2(qty * po.unitPrice);

  const goodsReceipt: GoodsReceipt = {
    id: grNumber,
    grNumber,
    poId: po.id,
    receiptDate: input.receiptDate,
    quantityReceived: qty,
    amount,
  };

  const journalEntry: JournalEntry = {
    id: jeNumber,
    docNumber: jeNumber,
    postingDate: input.receiptDate,
    type: 'Goods Receipt',
    reference: `${grNumber} / ${po.poNumber}`,
    lines: [
      { glAccountCode: po.glAccountCode, debit: amount, credit: 0 },
      { glAccountCode: '211000', debit: 0, credit: amount },
    ],
  };

  const newReceivedQty = round2(po.receivedQty + qty);
  const nextStatus = newReceivedQty >= po.quantity - 0.0001 ? 'Received' : 'Partially Received';

  const updatedPO: PurchaseOrder = {
    ...po,
    receivedQty: newReceivedQty,
    status: nextStatus,
  };

  return {
    ok: true,
    state: {
      ...state,
      purchaseOrders: state.purchaseOrders.map((p) => (p.id === po.id ? updatedPO : p)),
      goodsReceipts: [goodsReceipt, ...state.goodsReceipts],
      journalEntries: [journalEntry, ...state.journalEntries],
    },
    data: { goodsReceipt, journalEntry },
  };
}

export function evaluateThreeWayMatch(
  po: PurchaseOrder,
  invoiceQty: number,
  invoiceUnitPrice: number,
): ThreeWayMatchResult {
  const grQtyAvailable = round2(po.receivedQty - po.invoicedQty);
  const qtyMatches = Math.abs(invoiceQty - grQtyAvailable) < 0.0001;

  const priceVariancePct =
    po.unitPrice > 0
      ? round2(((invoiceUnitPrice - po.unitPrice) / po.unitPrice) * 100)
      : 0;
  const priceWithinTolerance =
    po.unitPrice > 0 &&
    Math.abs(invoiceUnitPrice - po.unitPrice) / po.unitPrice <= 0.02 + 1e-9;

  const reasons: string[] = [];
  if (!qtyMatches) {
    reasons.push(
      `Quantity mismatch: Invoice qty (${invoiceQty}) differs from Goods Receipt qty (${grQtyAvailable})`,
    );
  }
  if (!priceWithinTolerance) {
    const sign = priceVariancePct > 0 ? '+' : '';
    reasons.push(
      `Price variance (${sign}${priceVariancePct.toFixed(2)}%) exceeds ±2.00% tolerance vs PO price (${formatINR(po.unitPrice)})`,
    );
  }

  const invoiceNetValue = round2(invoiceQty * invoiceUnitPrice);
  const gstAmount = round2(invoiceNetValue * 0.18);
  const totalAmount = round2(invoiceNetValue + gstAmount);

  return {
    poQty: po.quantity,
    grQtyAvailable,
    invoiceQty,
    poUnitPrice: po.unitPrice,
    grUnitPrice: po.unitPrice,
    invoiceUnitPrice,
    poNetValue: po.netValue,
    grNetValue: round2(grQtyAvailable * po.unitPrice),
    invoiceNetValue,
    gstAmount,
    totalAmount,
    qtyMatches,
    priceVariancePct,
    priceWithinTolerance,
    isBlocked: reasons.length > 0,
    reasons,
  };
}

export interface PostSupplierInvoiceInput {
  poId: string;
  invoiceNumber: string;
  invoiceDate: string;
  quantity: number;
  unitPrice: number;
}

export function postSupplierInvoice(
  state: AppState,
  input: PostSupplierInvoiceInput,
): ActionResult<{ invoice: SupplierInvoice; journalEntry: JournalEntry; match: ThreeWayMatchResult }> {
  const po = state.purchaseOrders.find((p) => p.id === input.poId);
  if (!po) return { ok: false, error: 'Select a valid Purchase Order.', state };

  const availableGrQty = round2(po.receivedQty - po.invoicedQty);
  if (availableGrQty <= 0) {
    return {
      ok: false,
      error: `PO ${po.poNumber} has no uninvoiced Goods Receipt quantity.`,
      state,
    };
  }

  const invoiceNumber = input.invoiceNumber.trim();
  const quantity = Number(input.quantity);
  const unitPrice = round2(Number(input.unitPrice));

  if (!invoiceNumber || !input.invoiceDate) {
    return { ok: false, error: 'Invoice number and invoice date are mandatory.', state };
  }
  if (
    state.invoices.some(
      (inv) => inv.invoiceNumber.toLowerCase() === invoiceNumber.toLowerCase(),
    )
  ) {
    return {
      ok: false,
      error: `Invoice number "${invoiceNumber}" already exists.`,
      state,
    };
  }
  if (!Number.isFinite(quantity) || quantity <= 0) {
    return { ok: false, error: 'Invoice quantity must be greater than zero.', state };
  }
  if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
    return { ok: false, error: 'Invoice unit price must be greater than zero.', state };
  }

  const supplier = state.suppliers.find((s) => s.id === po.supplierId);
  if (!supplier) return { ok: false, error: 'Supplier not found.', state };

  const match = evaluateThreeWayMatch(po, quantity, unitPrice);
  const dueDate = addDays(input.invoiceDate, supplier.paymentTermsDays);
  const invId = nextSeqNumber(state.invoices, 'INV', 7001, 4);
  const jeNumber = nextSeqNumber(state.journalEntries, 'JE', 10001, 5);

  const invoice: SupplierInvoice = {
    id: invId,
    invoiceNumber,
    poId: po.id,
    supplierId: supplier.id,
    invoiceDate: input.invoiceDate,
    dueDate,
    quantity,
    unitPrice,
    netAmount: match.invoiceNetValue,
    gstAmount: match.gstAmount,
    totalAmount: match.totalAmount,
    status: match.isBlocked ? 'Blocked' : 'Open',
    blockReason: match.isBlocked ? match.reasons.join('; ') : undefined,
  };

  const journalEntry: JournalEntry = {
    id: jeNumber,
    docNumber: jeNumber,
    postingDate: input.invoiceDate,
    type: 'Supplier Invoice',
    reference: `${invoiceNumber} / ${po.poNumber}`,
    lines: [
      { glAccountCode: '211000', debit: match.invoiceNetValue, credit: 0 },
      { glAccountCode: '150000', debit: match.gstAmount, credit: 0 },
      { glAccountCode: '210000', debit: 0, credit: match.totalAmount },
    ],
  };

  const newInvoicedQty = round2(po.invoicedQty + quantity);
  let nextPOStatus = po.status;
  if (match.isBlocked) {
    nextPOStatus = 'Invoiced-Blocked';
  } else if (po.receivedQty >= po.quantity - 0.0001) {
    nextPOStatus = 'Invoiced-Open';
  }

  const updatedPO: PurchaseOrder = {
    ...po,
    invoicedQty: newInvoicedQty,
    status: nextPOStatus,
  };

  const nextState: AppState = {
    ...state,
    purchaseOrders: state.purchaseOrders.map((p) => (p.id === po.id ? updatedPO : p)),
    invoices: [invoice, ...state.invoices],
    journalEntries: [journalEntry, ...state.journalEntries],
  };

  if (match.isBlocked) {
    return {
      ok: true,
      warning: `3-Way Match failed — Invoice ${invoiceNumber} posted with status "Blocked": ${match.reasons.join('. ')}`,
      state: nextState,
      data: { invoice, journalEntry, match },
    };
  }

  return {
    ok: true,
    state: nextState,
    data: { invoice, journalEntry, match },
  };
}

export function releaseInvoiceBlock(
  state: AppState,
  invoiceId: string,
): ActionResult<SupplierInvoice> {
  const inv = state.invoices.find((i) => i.id === invoiceId);
  if (!inv) return { ok: false, error: 'Invoice not found.', state };
  if (inv.status !== 'Blocked') {
    return { ok: false, error: 'Only Blocked invoices can be released.', state };
  }

  const releasedInv: SupplierInvoice = {
    ...inv,
    status: 'Open',
    blockReason: undefined,
  };

  const updatedInvoices = state.invoices.map((i) => (i.id === invoiceId ? releasedInv : i));

  const updatedPOs = state.purchaseOrders.map((po) => {
    if (po.id !== inv.poId) return po;
    const stillHasBlocked = updatedInvoices.some(
      (i) => i.poId === po.id && i.status === 'Blocked',
    );
    if (!stillHasBlocked && po.status === 'Invoiced-Blocked') {
      return { ...po, status: 'Invoiced-Open' as const };
    }
    return po;
  });

  return {
    ok: true,
    state: {
      ...state,
      invoices: updatedInvoices,
      purchaseOrders: updatedPOs,
    },
    data: releasedInv,
  };
}

export function proposePayments(state: AppState, runDate: string): PaymentProposal {
  const cutoffDate = addDays(runDate, 7);
  const proposed: SupplierInvoice[] = [];
  const excluded: PaymentProposal['excluded'] = [];

  for (const inv of state.invoices) {
    if (inv.status === 'Paid') continue;
    if (inv.status === 'Blocked') {
      excluded.push({
        invoice: inv,
        reason: 'Blocked',
        detail: inv.blockReason || 'Blocked due to 3-way match variance',
      });
    } else if (inv.dueDate <= cutoffDate) {
      proposed.push(inv);
    } else {
      const daysUntilDue = diffDays(inv.dueDate, runDate);
      excluded.push({
        invoice: inv,
        reason: 'Not due',
        detail: `Due ${formatDisplayDate(inv.dueDate)} (${daysUntilDue} days out)`,
      });
    }
  }

  proposed.sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  excluded.sort((a, b) => a.invoice.dueDate.localeCompare(b.invoice.dueDate));

  const totalProposedAmount = round2(
    proposed.reduce((sum, inv) => sum + inv.totalAmount, 0),
  );

  return { proposed, excluded, totalProposedAmount };
}

export function executePaymentRun(
  state: AppState,
  runDate: string,
): ActionResult<{ payments: Payment[]; journalEntries: JournalEntry[] }> {
  if (!runDate) {
    return { ok: false, error: 'Payment run date is mandatory.', state };
  }

  const proposal = proposePayments(state, runDate);
  if (proposal.proposed.length === 0) {
    return {
      ok: false,
      error: 'No open invoices qualify for payment within 7 days of the selected run date.',
      state,
    };
  }

  let currentPayments = [...state.payments];
  let currentEntries = [...state.journalEntries];
  const createdPayments: Payment[] = [];
  const createdEntries: JournalEntry[] = [];
  const paidInvoiceIds = new Set<string>();

  for (const inv of proposal.proposed) {
    const payNumber = nextSeqNumber(currentPayments, 'PAY', 8001, 4);
    const jeNumber = nextSeqNumber(currentEntries, 'JE', 10001, 5);

    const payment: Payment = {
      id: payNumber,
      paymentNumber: payNumber,
      paymentDate: runDate,
      invoiceId: inv.id,
      supplierId: inv.supplierId,
      amount: inv.totalAmount,
    };

    const je: JournalEntry = {
      id: jeNumber,
      docNumber: jeNumber,
      postingDate: runDate,
      type: 'Payment',
      reference: `${payNumber} / ${inv.invoiceNumber}`,
      lines: [
        { glAccountCode: '210000', debit: inv.totalAmount, credit: 0 },
        { glAccountCode: '120000', debit: 0, credit: inv.totalAmount },
      ],
    };

    currentPayments = [payment, ...currentPayments];
    currentEntries = [je, ...currentEntries];
    createdPayments.push(payment);
    createdEntries.push(je);
    paidInvoiceIds.add(inv.id);
  }

  const updatedInvoices = state.invoices.map((inv) =>
    paidInvoiceIds.has(inv.id)
      ? { ...inv, status: 'Paid' as const, paidDate: runDate }
      : inv,
  );

  const updatedPOs = state.purchaseOrders.map((po) => {
    const poInvoices = updatedInvoices.filter((i) => i.poId === po.id);
    if (
      poInvoices.length > 0 &&
      poInvoices.every((i) => i.status === 'Paid') &&
      po.receivedQty >= po.quantity - 0.0001
    ) {
      return { ...po, status: 'Paid' as const };
    }
    return po;
  });

  return {
    ok: true,
    state: {
      ...state,
      invoices: updatedInvoices,
      purchaseOrders: updatedPOs,
      payments: currentPayments,
      journalEntries: currentEntries,
    },
    data: { payments: createdPayments, journalEntries: createdEntries },
  };
}

export function calculateTrialBalance(state: AppState): {
  totalDebits: number;
  totalCredits: number;
  difference: number;
  isBalanced: boolean;
} {
  let totalDebits = 0;
  let totalCredits = 0;
  for (const je of state.journalEntries) {
    for (const line of je.lines) {
      totalDebits = round2(totalDebits + line.debit);
      totalCredits = round2(totalCredits + line.credit);
    }
  }
  const difference = round2(totalDebits - totalCredits);
  return {
    totalDebits,
    totalCredits,
    difference,
    isBalanced: Math.abs(difference) < 0.01,
  };
}

export function calculateApAgeing(state: AppState, asOnDate: string): AgeingReport {
  const rowMap = new Map<string, AgeingRow>();

  for (const supplier of state.suppliers) {
    rowMap.set(supplier.id, {
      supplier,
      notDue: 0,
      bucket0to30: 0,
      bucket31to60: 0,
      bucket61to90: 0,
      bucket90Plus: 0,
      total: 0,
    });
  }

  for (const inv of state.invoices) {
    if (inv.status === 'Paid') continue;
    if (inv.invoiceDate > asOnDate) continue;

    const row = rowMap.get(inv.supplierId);
    if (!row) continue;

    const daysPastDue = diffDays(asOnDate, inv.dueDate);
    if (daysPastDue <= 0) {
      row.notDue = round2(row.notDue + inv.totalAmount);
    } else if (daysPastDue <= 30) {
      row.bucket0to30 = round2(row.bucket0to30 + inv.totalAmount);
    } else if (daysPastDue <= 60) {
      row.bucket31to60 = round2(row.bucket31to60 + inv.totalAmount);
    } else if (daysPastDue <= 90) {
      row.bucket61to90 = round2(row.bucket61to90 + inv.totalAmount);
    } else {
      row.bucket90Plus = round2(row.bucket90Plus + inv.totalAmount);
    }
    row.total = round2(row.total + inv.totalAmount);
  }

  const rows = Array.from(rowMap.values()).filter((r) => r.total > 0);
  rows.sort((a, b) => b.total - a.total);

  const totals = rows.reduce(
    (acc, r) => ({
      notDue: round2(acc.notDue + r.notDue),
      bucket0to30: round2(acc.bucket0to30 + r.bucket0to30),
      bucket31to60: round2(acc.bucket31to60 + r.bucket31to60),
      bucket61to90: round2(acc.bucket61to90 + r.bucket61to90),
      bucket90Plus: round2(acc.bucket90Plus + r.bucket90Plus),
      total: round2(acc.total + r.total),
    }),
    {
      notDue: 0,
      bucket0to30: 0,
      bucket31to60: 0,
      bucket61to90: 0,
      bucket90Plus: 0,
      total: 0,
    },
  );

  return { asOnDate, rows, totals };
}

export function calculateDashboardMetrics(state: AppState): DashboardMetrics {
  const openPOCount = state.purchaseOrders.filter(
    (po) => po.status !== 'Paid' && po.status !== 'Rejected',
  ).length;

  const awaitingGRCount = state.purchaseOrders.filter(
    (po) =>
      (po.status === 'Ordered' || po.status === 'Partially Received') &&
      po.receivedQty < po.quantity,
  ).length;

  const blockedInvoiceCount = state.invoices.filter(
    (inv) => inv.status === 'Blocked',
  ).length;

  const proposal = proposePayments(state, state.referenceDate);
  const amountDueNext7Days = proposal.totalProposedAmount;

  const budgets = calculateAllCostCentreBudgets(state);
  const costCentresOver90Count = budgets.filter((b) => b.percentUsed > 90).length;

  return {
    supplierCount: state.suppliers.length,
    openPOCount,
    awaitingGRCount,
    blockedInvoiceCount,
    amountDueNext7Days,
    costCentresOver90Count,
  };
}
