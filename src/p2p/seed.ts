import { addDays, getTodayISO } from './format';
import {
  createPurchaseOrder,
  executePaymentRun,
  postGoodsReceipt,
  postSupplierInvoice,
} from './engine';
import { AppState, CostCentre, GLAccount, Supplier } from './types';

export const SEED_SUPPLIERS: Supplier[] = [
  { id: 'S001', name: 'PrintWorks Pvt Ltd', city: 'Noida', gstin: '09AABCP1234F1Z5', paymentTermsDays: 30 },
  { id: 'S002', name: 'Shree Office Supplies', city: 'Delhi', gstin: '07AADCS5678G1Z2', paymentTermsDays: 30 },
  { id: 'S003', name: 'TechNova IT Solutions', city: 'Gurugram', gstin: '06AABCT9012H1Z8', paymentTermsDays: 45 },
  { id: 'S004', name: 'Bharat Logistics Ltd', city: 'Ghaziabad', gstin: '09AAACB3456J1Z1', paymentTermsDays: 15 },
  { id: 'S005', name: 'GreenLeaf Catering', city: 'Noida', gstin: '09AADCG7890K1Z4', paymentTermsDays: 15 },
  { id: 'S006', name: 'Apex Facility Services', city: 'Noida', gstin: '09AABCA2345L1Z9', paymentTermsDays: 30 },
  { id: 'S007', name: 'Delta Electricals', city: 'Faridabad', gstin: '06AAACD6789M1Z3', paymentTermsDays: 30 },
  { id: 'S008', name: 'Orbit Travel Services', city: 'New Delhi', gstin: '07AAACO1122N1Z7', paymentTermsDays: 7 },
];

export const SEED_COST_CENTRES: CostCentre[] = [
  { id: 'CC100', name: 'Marketing', owner: 'R. Mehta', annualBudget: 500000 },
  { id: 'CC200', name: 'IT', owner: 'S. Iyer', annualBudget: 800000 },
  { id: 'CC300', name: 'HR', owner: 'P. Nair', annualBudget: 300000 },
  { id: 'CC400', name: 'Finance', owner: 'A. Kapoor', annualBudget: 250000 },
  { id: 'CC500', name: 'Operations', owner: 'V. Singh', annualBudget: 1000000 },
  { id: 'CC600', name: 'Administration', owner: 'N. Rao', annualBudget: 400000 },
];

export const SEED_GL_ACCOUNTS: GLAccount[] = [
  { code: '120000', name: 'Bank-HDFC', type: 'Asset' },
  { code: '140000', name: 'Inventory', type: 'Asset' },
  { code: '150000', name: 'Input GST', type: 'Asset' },
  { code: '210000', name: 'Trade Payables', type: 'Liability' },
  { code: '211000', name: 'GR/IR Clearing', type: 'Liability' },
  { code: '610100', name: 'Advertising & Printing', type: 'Expense' },
  { code: '610200', name: 'IT Services', type: 'Expense' },
  { code: '610300', name: 'Office Supplies', type: 'Expense' },
  { code: '610400', name: 'Travel', type: 'Expense' },
  { code: '610500', name: 'Freight & Logistics', type: 'Expense' },
  { code: '610600', name: 'Facility & Maintenance', type: 'Expense' },
  { code: '610700', name: 'Catering & Staff Welfare', type: 'Expense' },
];

interface SeedScenario {
  supplierId: string;
  costCentreId: string;
  glAccountCode: string;
  description: string;
  quantity: number;
  unitPrice: number;
  orderOffsetDays: number;
  deliveryOffsetDays: number;
  grOffsetDays?: number;
  invoice?: {
    invoiceNumber: string;
    invoiceOffsetDays: number;
    qty?: number;
    unitPrice?: number;
  };
  paidOffsetDays?: number;
}

/**
 * 24 deterministic POs spread across all 8 suppliers (3 per supplier) and all 6 cost centres.
 * Budget targets:
 * - CC100 Marketing (5,00,000): 4,10,000 total (82.0%) -> Watch
 * - CC200 IT (8,00,000): 4,40,000 total (55.0%) -> On track
 * - CC300 HR (3,00,000): 1,70,000 total (56.7%) -> On track
 * - CC400 Finance (2,50,000): 2,32,000 total (92.8%) -> Action (>90%)
 * - CC500 Operations (10,00,000): 5,80,000 total (58.0%) -> On track
 * - CC600 Administration (4,00,000): 2,30,000 total (57.5%) -> On track
 *
 * Notice we temporarily raise CC400's budget cap only if needed? No! 92.8% is <= 100%,
 * Wait: createPurchaseOrder marks >90% as "Pending Approval", so for CC400 we can
 * create its POs via direct seed state OR approve the >90% PO during seeding so all
 * 24 POs are in Ordered/Received/Invoiced-Open/Invoiced-Blocked/Paid!
 * Even simpler: we run createPurchaseOrder and if Pending Approval, auto-approve during seed!
 */
const SEED_SCENARIOS: SeedScenario[] = [
  // --- CC100 Marketing (Total = 1,40,000 + 1,10,000 + 80,000 + 80,000 = 4,10,000 = 82.0%) ---
  // 1. S001 PrintWorks | Paid
  {
    supplierId: 'S001',
    costCentreId: 'CC100',
    glAccountCode: '610100',
    description: 'Annual Brand Collateral & Product Brochures',
    quantity: 200,
    unitPrice: 700, // 1,40,000
    orderOffsetDays: -112,
    deliveryOffsetDays: -102,
    grOffsetDays: -100,
    invoice: { invoiceNumber: 'PW-2026-101', invoiceOffsetDays: -98 },
    paidOffsetDays: -68,
  },
  // 2. S001 PrintWorks | Invoiced-Open (Not due -> due in +4 days, shows in due next 7 days & Payment Run)
  {
    supplierId: 'S001',
    costCentreId: 'CC100',
    glAccountCode: '610100',
    description: 'Q4 Trade Expo Banners & Standees',
    quantity: 100,
    unitPrice: 1100, // 1,10,000
    orderOffsetDays: -34,
    deliveryOffsetDays: -28,
    grOffsetDays: -27,
    invoice: { invoiceNumber: 'PW-2026-214', invoiceOffsetDays: -26 }, // Net 30 => due +4d
  },
  // 3. S008 Orbit Travel | Invoiced-Open (90+ days past due: inv -115d, Net 7 => due -108d)
  {
    supplierId: 'S008',
    costCentreId: 'CC100',
    glAccountCode: '610400',
    description: 'Regional Dealer Roadshow Airfare & Hotels',
    quantity: 8,
    unitPrice: 10000, // 80,000
    orderOffsetDays: -120,
    deliveryOffsetDays: -116,
    grOffsetDays: -116,
    invoice: { invoiceNumber: 'ORB-2026-019', invoiceOffsetDays: -115 },
  },
  // 4. S001 PrintWorks | Ordered (Committed 80,000)
  {
    supplierId: 'S001',
    costCentreId: 'CC100',
    glAccountCode: '610100',
    description: 'Festive Packaging & Dealer Kits',
    quantity: 160,
    unitPrice: 500, // 80,000
    orderOffsetDays: -4,
    deliveryOffsetDays: 10,
  },

  // --- CC200 IT (Total = 1,80,000 + 1,20,000 + 85,000 + 55,000 = 4,40,000 = 55.0%) ---
  // 5. S003 TechNova | Paid
  {
    supplierId: 'S003',
    costCentreId: 'CC200',
    glAccountCode: '610200',
    description: 'Enterprise ERP Cloud Backup & Licensing',
    quantity: 12,
    unitPrice: 15000, // 1,80,000
    orderOffsetDays: -105,
    deliveryOffsetDays: -95,
    grOffsetDays: -94,
    invoice: { invoiceNumber: 'TN-2026-408', invoiceOffsetDays: -92 },
    paidOffsetDays: -48,
  },
  // 6. S003 TechNova | Invoiced-Blocked (Price variance +8.33%)
  {
    supplierId: 'S003',
    costCentreId: 'CC200',
    glAccountCode: '610200',
    description: 'Endpoint Security Suite Renewal (60 Seats)',
    quantity: 60,
    unitPrice: 2000, // 1,20,000
    orderOffsetDays: -62,
    deliveryOffsetDays: -55,
    grOffsetDays: -54,
    invoice: {
      invoiceNumber: 'TN-2026-512',
      invoiceOffsetDays: -52, // Net 45 => due -7d (0-30 bucket)
      qty: 60,
      unitPrice: 2180, // +9% -> Blocked
    },
  },
  // 7. S003 TechNova | Received (awaiting invoice)
  {
    supplierId: 'S003',
    costCentreId: 'CC200',
    glAccountCode: '610200',
    description: 'Network Firewall Hardware & Setup',
    quantity: 5,
    unitPrice: 17000, // 85,000
    orderOffsetDays: -18,
    deliveryOffsetDays: -8,
    grOffsetDays: -6,
  },
  // 8. S002 Shree Office | Ordered (Committed 55,000)
  {
    supplierId: 'S002',
    costCentreId: 'CC200',
    glAccountCode: '610300',
    description: 'Laser Toner Cartridges & Peripherals',
    quantity: 25,
    unitPrice: 2200, // 55,000
    orderOffsetDays: -3,
    deliveryOffsetDays: 7,
  },

  // --- CC300 HR (Total = 60,000 + 48,000 + 36,000 + 26,000 = 1,70,000 = 56.7%) ---
  // 9. S005 GreenLeaf | Paid
  {
    supplierId: 'S005',
    costCentreId: 'CC300',
    glAccountCode: '610700',
    description: 'Annual Employee Townhall Catering',
    quantity: 120,
    unitPrice: 500, // 60,000
    orderOffsetDays: -88,
    deliveryOffsetDays: -82,
    grOffsetDays: -81,
    invoice: { invoiceNumber: 'GLC-2026-088', invoiceOffsetDays: -80 },
    paidOffsetDays: -65,
  },
  // 10. S005 GreenLeaf | Invoiced-Open (31-60 days past due: inv -60d, Net 15 => due -45d)
  {
    supplierId: 'S005',
    costCentreId: 'CC300',
    glAccountCode: '610700',
    description: 'Campus Recruitment Drive Hospitality',
    quantity: 80,
    unitPrice: 600, // 48,000
    orderOffsetDays: -68,
    deliveryOffsetDays: -62,
    grOffsetDays: -61,
    invoice: { invoiceNumber: 'GLC-2026-142', invoiceOffsetDays: -60 },
  },
  // 11. S008 Orbit Travel | Invoiced-Open (Not due -> due +2d, due in next 7 days)
  {
    supplierId: 'S008',
    costCentreId: 'CC300',
    glAccountCode: '610400',
    description: 'Leadership Assessment Travel Bookings',
    quantity: 4,
    unitPrice: 9000, // 36,000
    orderOffsetDays: -12,
    deliveryOffsetDays: -7,
    grOffsetDays: -6,
    invoice: { invoiceNumber: 'ORB-2026-305', invoiceOffsetDays: -5 }, // Net 7 => due +2d
  },
  // 12. S005 GreenLeaf | Received (awaiting invoice)
  {
    supplierId: 'S005',
    costCentreId: 'CC300',
    glAccountCode: '610700',
    description: 'Onboarding Induction Lunch Kits',
    quantity: 65,
    unitPrice: 400, // 26,000
    orderOffsetDays: -10,
    deliveryOffsetDays: -4,
    grOffsetDays: -3,
  },

  // --- CC400 Finance (Total = 72,000 + 68,000 + 52,000 + 40,000 = 2,32,000 = 92.8% -> Action >90%) ---
  // 13. S002 Shree Office | Paid
  {
    supplierId: 'S002',
    costCentreId: 'CC400',
    glAccountCode: '610300',
    description: 'Statutory Audit Archival Binders & Stationery',
    quantity: 120,
    unitPrice: 600, // 72,000
    orderOffsetDays: -95,
    deliveryOffsetDays: -89,
    grOffsetDays: -88,
    invoice: { invoiceNumber: 'SOS-2026-119', invoiceOffsetDays: -86 },
    paidOffsetDays: -56,
  },
  // 14. S008 Orbit Travel | Invoiced-Open (0-30 days past due: inv -25d, Net 7 => due -18d)
  {
    supplierId: 'S008',
    costCentreId: 'CC400',
    glAccountCode: '610400',
    description: 'GST & Tax Tribunal Hearing Travel',
    quantity: 4,
    unitPrice: 17000, // 68,000
    orderOffsetDays: -32,
    deliveryOffsetDays: -27,
    grOffsetDays: -26,
    invoice: { invoiceNumber: 'ORB-2026-288', invoiceOffsetDays: -25 },
  },
  // 15. S002 Shree Office | Invoiced-Blocked (Quantity mismatch: invoiced 44 vs 40 GR)
  {
    supplierId: 'S002',
    costCentreId: 'CC400',
    glAccountCode: '610300',
    description: 'Thermal Voucher Paper & Cheque Books',
    quantity: 40,
    unitPrice: 1300, // 52,000
    orderOffsetDays: -44,
    deliveryOffsetDays: -38,
    grOffsetDays: -37,
    invoice: {
      invoiceNumber: 'SOS-2026-264',
      invoiceOffsetDays: -35, // Net 30 => due -5d (0-30 bucket)
      qty: 44,
      unitPrice: 1300,
    },
  },
  // 16. S006 Apex Facility | Ordered (Committed 40,000 -> pushes CC400 to 92.8%)
  {
    supplierId: 'S006',
    costCentreId: 'CC400',
    glAccountCode: '610600',
    description: 'Secure Document Vault & Fireproof Cabinets',
    quantity: 2,
    unitPrice: 20000, // 40,000
    orderOffsetDays: -5,
    deliveryOffsetDays: 12,
  },

  // --- CC500 Operations (Total = 1,60,000 + 1,25,000 + 1,10,000 + 95,000 + 90,000 = 5,80,000 = 58.0%) ---
  // 17. S004 Bharat Logistics | Paid
  {
    supplierId: 'S004',
    costCentreId: 'CC500',
    glAccountCode: '610500',
    description: 'North Zone Hub Linehaul Freight Batch A',
    quantity: 20,
    unitPrice: 8000, // 1,60,000
    orderOffsetDays: -110,
    deliveryOffsetDays: -104,
    grOffsetDays: -103,
    invoice: { invoiceNumber: 'BL-2026-701', invoiceOffsetDays: -101 },
    paidOffsetDays: -86,
  },
  // 18. S004 Bharat Logistics | Invoiced-Open (61-90 days past due: inv -90d, Net 15 => due -75d)
  {
    supplierId: 'S004',
    costCentreId: 'CC500',
    glAccountCode: '610500',
    description: 'Interstate Cold-Chain Express Dispatch',
    quantity: 25,
    unitPrice: 5000, // 1,25,000
    orderOffsetDays: -98,
    deliveryOffsetDays: -92,
    grOffsetDays: -91,
    invoice: { invoiceNumber: 'BL-2026-749', invoiceOffsetDays: -90 },
  },
  // 19. S007 Delta Electricals | Paid
  {
    supplierId: 'S007',
    costCentreId: 'CC500',
    glAccountCode: '140000',
    description: 'Industrial Switchgear & Warehouse Spares',
    quantity: 22,
    unitPrice: 5000, // 1,10,000
    orderOffsetDays: -80,
    deliveryOffsetDays: -73,
    grOffsetDays: -72,
    invoice: { invoiceNumber: 'DE-2026-311', invoiceOffsetDays: -70 },
    paidOffsetDays: -40,
  },
  // 20. S007 Delta Electricals | Received (awaiting invoice)
  {
    supplierId: 'S007',
    costCentreId: 'CC500',
    glAccountCode: '610600',
    description: 'Warehouse High-Bay LED Retrofits',
    quantity: 50,
    unitPrice: 1900, // 95,000
    orderOffsetDays: -16,
    deliveryOffsetDays: -7,
    grOffsetDays: -5,
  },
  // 21. S004 Bharat Logistics | Ordered (Committed 90,000)
  {
    supplierId: 'S004',
    costCentreId: 'CC500',
    glAccountCode: '610500',
    description: 'West Corridor Containerized Freight Contract',
    quantity: 15,
    unitPrice: 6000, // 90,000
    orderOffsetDays: -2,
    deliveryOffsetDays: 14,
  },

  // --- CC600 Administration (Total = 75,000 + 64,000 + 51,000 + 40,000 = 2,30,000 = 57.5%) ---
  // 22. S006 Apex Facility | Invoiced-Open (31-60 days past due: inv -75d, Net 30 => due -45d)
  {
    supplierId: 'S006',
    costCentreId: 'CC600',
    glAccountCode: '610600',
    description: 'HQ HVAC Chiller Preventive Maintenance',
    quantity: 3,
    unitPrice: 25000, // 75,000
    orderOffsetDays: -85,
    deliveryOffsetDays: -77,
    grOffsetDays: -76,
    invoice: { invoiceNumber: 'AFS-2026-412', invoiceOffsetDays: -75 },
  },
  // 23. S007 Delta Electricals | Invoiced-Blocked (Price variance +5.0%)
  {
    supplierId: 'S007',
    costCentreId: 'CC600',
    glAccountCode: '610600',
    description: 'DG Set AMF Panel Servicing & Relays',
    quantity: 16,
    unitPrice: 4000, // 64,000
    orderOffsetDays: -20,
    deliveryOffsetDays: -14,
    grOffsetDays: -13,
    invoice: {
      invoiceNumber: 'DE-2026-489',
      invoiceOffsetDays: -12, // Net 30 => due +18d (Not due)
      qty: 16,
      unitPrice: 4200, // +5% -> Blocked
    },
  },
  // 24. S006 Apex Facility | Received (awaiting invoice)
  {
    supplierId: 'S006',
    costCentreId: 'CC600',
    glAccountCode: '610600',
    description: 'Campus Housekeeping & Pest Control Q4',
    quantity: 3,
    unitPrice: 17000, // 51,000
    orderOffsetDays: -14,
    deliveryOffsetDays: -5,
    grOffsetDays: -4,
  },
];

export function createInitialState(referenceDate = getTodayISO()): AppState {
  let state: AppState = {
    referenceDate,
    suppliers: [...SEED_SUPPLIERS],
    costCentres: [...SEED_COST_CENTRES],
    glAccounts: [...SEED_GL_ACCOUNTS],
    purchaseOrders: [],
    goodsReceipts: [],
    invoices: [],
    payments: [],
    journalEntries: [],
  };

  for (const scenario of SEED_SCENARIOS) {
    const orderDate = addDays(referenceDate, scenario.orderOffsetDays);
    const deliveryDate = addDays(referenceDate, scenario.deliveryOffsetDays);

    const poRes = createPurchaseOrder(state, {
      supplierId: scenario.supplierId,
      costCentreId: scenario.costCentreId,
      glAccountCode: scenario.glAccountCode,
      description: scenario.description,
      quantity: scenario.quantity,
      unitPrice: scenario.unitPrice,
      orderDate,
      deliveryDate,
    });
    state = poRes.state;
    const po = poRes.data;
    if (!po) continue;

    // Seed data POs that cross 90% (CC400 PO #16) are pre-approved so initial state reflects active committed spend
    if (po.status === 'Pending Approval') {
      state = {
        ...state,
        purchaseOrders: state.purchaseOrders.map((p) =>
          p.id === po.id ? { ...p, status: 'Ordered' } : p,
        ),
      };
    }

    if (scenario.grOffsetDays !== undefined) {
      const grDate = addDays(referenceDate, scenario.grOffsetDays);
      const grRes = postGoodsReceipt(state, {
        poId: po.id,
        quantityReceived: scenario.quantity,
        receiptDate: grDate,
      });
      state = grRes.state;
    }

    if (scenario.invoice) {
      const invDate = addDays(referenceDate, scenario.invoice.invoiceOffsetDays);
      const invRes = postSupplierInvoice(state, {
        poId: po.id,
        invoiceNumber: scenario.invoice.invoiceNumber,
        invoiceDate: invDate,
        quantity: scenario.invoice.qty ?? scenario.quantity,
        unitPrice: scenario.invoice.unitPrice ?? scenario.unitPrice,
      });
      state = invRes.state;

      if (scenario.paidOffsetDays !== undefined && invRes.data) {
        const payDate = addDays(referenceDate, scenario.paidOffsetDays);
        const inv = invRes.data.invoice;
        // Run payment specifically for this historical paid invoice
        const singleInvState: AppState = {
          ...state,
          invoices: state.invoices.map((i) =>
            i.id === inv.id ? i : i.status === 'Open' ? { ...i, status: 'Blocked' as const } : i,
          ),
        };
        const payRes = executePaymentRun(singleInvState, payDate);
        if (payRes.ok) {
          // Restore statuses of other invoices that were temporarily masked
          const maskedIds = new Set(
            state.invoices
              .filter((i) => i.id !== inv.id && i.status === 'Open')
              .map((i) => i.id),
          );
          state = {
            ...payRes.state,
            invoices: payRes.state.invoices.map((i) =>
              maskedIds.has(i.id) ? { ...i, status: 'Open' as const } : i,
            ),
          };
        }
      }
    }
  }

  return state;
}
