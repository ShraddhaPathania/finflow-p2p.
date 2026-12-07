import assert from 'node:assert/strict';
import test from 'node:test';
import {
  addCostCentre,
  addGLAccount,
  addSupplier,
  approvePurchaseOrder,
  calculateAllCostCentreBudgets,
  calculateApAgeing,
  calculateCostCentreBudget,
  calculateDashboardMetrics,
  calculateTrialBalance,
  createPurchaseOrder,
  evaluateThreeWayMatch,
  executePaymentRun,
  postGoodsReceipt,
  postSupplierInvoice,
  proposePayments,
  rejectPurchaseOrder,
  releaseInvoiceBlock,
} from './engine';
import { addDays, formatINR } from './format';
import { createInitialState } from './seed';

const REF_DATE = '2026-12-02';

test('Indian currency formatter formats lakhs and decimals accurately', () => {
  assert.equal(formatINR(120000), '₹1,20,000');
  assert.equal(formatINR(500000), '₹5,00,000');
  assert.equal(formatINR(1800.9), '₹1,800.90');
});

test('Seed data has required counts, statuses, 82% CC100 budget, balanced JE, and all 5 ageing buckets', () => {
  const state = createInitialState(REF_DATE);

  assert.equal(state.suppliers.length, 8);
  assert.equal(state.costCentres.length, 6);
  assert.equal(state.glAccounts.length, 12);
  assert.equal(state.purchaseOrders.length, 24);

  // Verify every supplier and cost centre has at least 1 PO
  for (const s of state.suppliers) {
    assert.ok(
      state.purchaseOrders.some((po) => po.supplierId === s.id),
      `Missing PO for supplier ${s.id}`,
    );
  }
  for (const cc of state.costCentres) {
    assert.ok(
      state.purchaseOrders.some((po) => po.costCentreId === cc.id),
      `Missing PO for cost centre ${cc.id}`,
    );
  }

  // Verify mixed statuses exist
  const statuses = new Set(state.purchaseOrders.map((po) => po.status));
  for (const expected of ['Ordered', 'Received', 'Invoiced-Open', 'Invoiced-Blocked', 'Paid'] as const) {
    assert.ok(statuses.has(expected), `Missing PO status ${expected}`);
  }

  // CC100 Marketing about 82% used
  const cc100 = calculateCostCentreBudget(state, 'CC100');
  assert.ok(cc100);
  assert.equal(cc100.percentUsed, 82);
  assert.equal(cc100.signal, 'Watch');

  // Trial balance must balance exactly
  const tb = calculateTrialBalance(state);
  assert.equal(tb.isBalanced, true);
  assert.equal(tb.difference, 0);
  assert.ok(tb.totalDebits > 0);

  // AP Ageing must have non-zero values in every single bucket
  const ageing = calculateApAgeing(state, REF_DATE);
  assert.ok(ageing.totals.notDue > 0, 'Expected non-zero Not due bucket');
  assert.ok(ageing.totals.bucket0to30 > 0, 'Expected non-zero 0-30 bucket');
  assert.ok(ageing.totals.bucket31to60 > 0, 'Expected non-zero 31-60 bucket');
  assert.ok(ageing.totals.bucket61to90 > 0, 'Expected non-zero 61-90 bucket');
  assert.ok(ageing.totals.bucket90Plus > 0, 'Expected non-zero 90+ bucket');

  // Dashboard metrics check
  const metrics = calculateDashboardMetrics(state);
  assert.equal(metrics.supplierCount, 8);
  assert.equal(metrics.blockedInvoiceCount, 3);
  assert.equal(metrics.costCentresOver90Count, 1);
  assert.ok(metrics.amountDueNext7Days > 0);
});

test('Master data validation rejects missing fields and duplicate IDs', () => {
  const state = createInitialState(REF_DATE);

  const dupSup = addSupplier(state, {
    id: 'S001',
    name: 'Dup',
    city: 'Delhi',
    gstin: '07AAAAA0000A1Z5',
    paymentTermsDays: 30,
  });
  assert.equal(dupSup.ok, false);

  const emptySup = addSupplier(state, {
    id: 'S009',
    name: '',
    city: 'Pune',
    gstin: '27AAAAA0000A1Z5',
    paymentTermsDays: 30,
  });
  assert.equal(emptySup.ok, false);

  const okSup = addSupplier(state, {
    id: 'S009',
    name: 'Kaveri Packaging',
    city: 'Pune',
    gstin: '27AAACK1111A1Z5',
    paymentTermsDays: 30,
  });
  assert.equal(okSup.ok, true);
  assert.equal(okSup.state.suppliers.length, 9);

  const dupCC = addCostCentre(state, {
    id: 'CC100',
    name: 'Dup',
    owner: 'X',
    annualBudget: 100000,
  });
  assert.equal(dupCC.ok, false);

  const dupGL = addGLAccount(state, {
    code: '610100',
    name: 'Dup',
    type: 'Expense',
  });
  assert.equal(dupGL.ok, false);
});

test('Create PO enforces <=90% Ordered, 90-100% Pending Approval + Approve/Reject, and >100% blocked', () => {
  let state = createInitialState(REF_DATE);
  // CC100 is at 4,10,000 / 5,00,000 (82%). Remaining = 90,000.
  // Adding 30,000 -> 4,40,000 (88%) -> Ordered
  const res1 = createPurchaseOrder(state, {
    supplierId: 'S001',
    costCentreId: 'CC100',
    glAccountCode: '610100',
    description: 'Brochure Reprint',
    quantity: 30,
    unitPrice: 1000,
    deliveryDate: addDays(REF_DATE, 10),
  });
  assert.equal(res1.ok, true);
  assert.equal(res1.data?.status, 'Ordered');
  state = res1.state;

  // Adding 30,000 more -> 4,70,000 (94%) -> Pending Approval
  const res2 = createPurchaseOrder(state, {
    supplierId: 'S001',
    costCentreId: 'CC100',
    glAccountCode: '610100',
    description: 'Trade Fair Booth',
    quantity: 30,
    unitPrice: 1000,
    deliveryDate: addDays(REF_DATE, 12),
  });
  assert.equal(res2.ok, true);
  assert.equal(res2.data?.status, 'Pending Approval');
  assert.ok(res2.warning);
  state = res2.state;

  // Adding 40,000 more -> 5,10,000 (102%) -> Error, blocked
  const res3 = createPurchaseOrder(state, {
    supplierId: 'S001',
    costCentreId: 'CC100',
    glAccountCode: '610100',
    description: 'Overbudget Campaign',
    quantity: 40,
    unitPrice: 1000,
    deliveryDate: addDays(REF_DATE, 15),
  });
  assert.equal(res3.ok, false);
  assert.ok(res3.error?.includes('Budget exceeded'));

  // Rejecting Pending Approval PO frees committed budget back to 88%
  const rejRes = rejectPurchaseOrder(state, res2.data!.id);
  assert.equal(rejRes.ok, true);
  assert.equal(rejRes.data?.status, 'Rejected');
  const ccAfterReject = calculateCostCentreBudget(rejRes.state, 'CC100');
  assert.equal(ccAfterReject?.percentUsed, 88);

  // Approving a Pending Approval PO moves it to Ordered
  const appRes = approvePurchaseOrder(state, res2.data!.id);
  assert.equal(appRes.ok, true);
  assert.equal(appRes.data?.status, 'Ordered');
});

test('Partial and full Goods Receipt + 3-Way Match + Release Block + Payment Run keep GL balanced', () => {
  let state = createInitialState(REF_DATE);

  // Pick an Ordered PO (e.g., PO-4504: qty 160 @ 500)
  const orderedPO = state.purchaseOrders.find((p) => p.status === 'Ordered')!;
  assert.ok(orderedPO);

  // Exceeding open qty fails
  const badGR = postGoodsReceipt(state, {
    poId: orderedPO.id,
    quantityReceived: orderedPO.quantity + 1,
    receiptDate: REF_DATE,
  });
  assert.equal(badGR.ok, false);

  // Partial GR (half)
  const halfQty = Math.floor(orderedPO.quantity / 2);
  const partialGR = postGoodsReceipt(state, {
    poId: orderedPO.id,
    quantityReceived: halfQty,
    receiptDate: REF_DATE,
  });
  assert.equal(partialGR.ok, true);
  state = partialGR.state;
  assert.equal(
    state.purchaseOrders.find((p) => p.id === orderedPO.id)?.status,
    'Partially Received',
  );

  // Remaining GR
  const remQty = orderedPO.quantity - halfQty;
  const fullGR = postGoodsReceipt(state, {
    poId: orderedPO.id,
    quantityReceived: remQty,
    receiptDate: REF_DATE,
  });
  assert.equal(fullGR.ok, true);
  state = fullGR.state;
  assert.equal(
    state.purchaseOrders.find((p) => p.id === orderedPO.id)?.status,
    'Received',
  );

  // 3-Way match evaluation: +1.5% within tolerance, +3% blocked
  const updatedPO = state.purchaseOrders.find((p) => p.id === orderedPO.id)!;
  const passMatch = evaluateThreeWayMatch(
    updatedPO,
    updatedPO.quantity,
    updatedPO.unitPrice * 1.015,
  );
  assert.equal(passMatch.isBlocked, false);

  const failMatch = evaluateThreeWayMatch(
    updatedPO,
    updatedPO.quantity,
    updatedPO.unitPrice * 1.03,
  );
  assert.equal(failMatch.isBlocked, true);

  // Post blocked invoice
  const invRes = postSupplierInvoice(state, {
    poId: updatedPO.id,
    invoiceNumber: 'TEST-INV-999',
    invoiceDate: REF_DATE,
    quantity: updatedPO.quantity,
    unitPrice: updatedPO.unitPrice * 1.05,
  });
  assert.equal(invRes.ok, true);
  assert.equal(invRes.data?.invoice.status, 'Blocked');
  state = invRes.state;

  // Payment proposal excludes Blocked invoice
  const prop1 = proposePayments(state, REF_DATE);
  assert.ok(
    prop1.excluded.some(
      (e) => e.invoice.id === invRes.data!.invoice.id && e.reason === 'Blocked',
    ),
  );

  // Release block -> moves to Open
  const relRes = releaseInvoiceBlock(state, invRes.data!.invoice.id);
  assert.equal(relRes.ok, true);
  assert.equal(relRes.data?.status, 'Open');
  state = relRes.state;

  // Execute payment run on runDate + 30 days so all Open invoices qualify
  const payDate = addDays(REF_DATE, 30);
  const payRes = executePaymentRun(state, payDate);
  assert.equal(payRes.ok, true);
  state = payRes.state;
  assert.equal(
    state.invoices.find((i) => i.id === invRes.data!.invoice.id)?.status,
    'Paid',
  );

  // Trial balance must remain 0 difference after every transaction
  const tb = calculateTrialBalance(state);
  assert.equal(tb.isBalanced, true);
  assert.equal(tb.difference, 0);

  // All cost centre budget signals are valid
  const allBudgets = calculateAllCostCentreBudgets(state);
  assert.equal(allBudgets.length, 6);
});
