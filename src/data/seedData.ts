import type {
  DailySettlement,
  DeliveryInvoice,
  DiscountRule,
  Distributor,
  ERPState,
  PaymentRecord,
  Product,
  ProductionRecord,
  PurchaseRecord,
  ReturnClassification,
  ReturnNote,
  Route,
  Shop,
  StockLoadingNote,
  StockMovement,
} from '../types/erp';
import {
  buildDeliveryLine,
  isWriteOffClassification,
  resolveEffectivePrice,
  roundCurrency,
} from '../utils/accounting';

const TODAY = '2026-12-29';

const formatOffsetDate = (daysAgo: number): string => {
  const d = new Date('2026-12-29T12:00:00+05:30');
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().slice(0, 10);
};

// Map products to our real generated WebP bakery photography assets
export const SEED_PRODUCTS: Product[] = [
  { id: 'p-1', code: 'BRD-001', name: 'White Bread Loaf', nameSi: 'සුදු පාන් ගෙඩිය', category: 'Bread', productionCost: 100, sellingPrice: 150, retailPrice: 170, unit: 'Loaf', stock: 340, image: '/assets/products/bread-white.webp', active: true },
  { id: 'p-2', code: 'BRD-002', name: 'Sliced Bread', nameSi: 'පෙති කැපූ පාන්', category: 'Bread', productionCost: 120, sellingPrice: 180, retailPrice: 210, unit: 'Pack', stock: 220, image: '/assets/products/sliced-bread.webp', active: true },
  { id: 'p-3', code: 'BRD-003', name: 'Roast Bread', nameSi: 'රෝස් පාන්', category: 'Bread', productionCost: 35, sellingPrice: 55, retailPrice: 65, unit: 'Unit', stock: 410, image: '/assets/products/roast-bread.webp', active: true },
  { id: 'p-4', code: 'BRD-004', name: 'Brown Bread', nameSi: 'දුඹුරු පාන්', category: 'Bread', productionCost: 115, sellingPrice: 170, retailPrice: 195, unit: 'Loaf', stock: 120, image: '/assets/products/bread-white.webp', active: true },
  { id: 'p-5', code: 'BRD-005', name: 'Sandwich Bread', nameSi: 'සැන්ඩ්විච් පාන්', category: 'Bread', productionCost: 150, sellingPrice: 220, retailPrice: 250, unit: 'Pack', stock: 130, image: '/assets/products/sliced-bread.webp', active: true },
  { id: 'p-6', code: 'BUN-001', name: 'Fish Bun', nameSi: 'මාළු පාන්', category: 'Buns', productionCost: 48, sellingPrice: 75, retailPrice: 90, unit: 'Unit', stock: 460, image: '/assets/products/fish-bun.webp', active: true },
  { id: 'p-7', code: 'BUN-002', name: 'Egg Bun', nameSi: 'බිත්තර පාන්', category: 'Buns', productionCost: 55, sellingPrice: 85, retailPrice: 100, unit: 'Unit', stock: 310, image: '/assets/products/egg-bun.webp', active: true },
  { id: 'p-8', code: 'BUN-003', name: 'Sausage Bun', nameSi: 'සොසේජස් බනිස්', category: 'Buns', productionCost: 65, sellingPrice: 100, retailPrice: 120, unit: 'Unit', stock: 280, image: '/assets/products/sausage-bun.webp', active: true },
  { id: 'p-9', code: 'BUN-004', name: 'Cream Bun', nameSi: 'ක්‍රීම් බනිස්', category: 'Buns', productionCost: 42, sellingPrice: 70, retailPrice: 85, unit: 'Unit', stock: 360, image: '/assets/products/cream-bun.webp', active: true },
  { id: 'p-10', code: 'BUN-005', name: 'Butter Bun', nameSi: 'බටර් බනිස්', category: 'Buns', productionCost: 34, sellingPrice: 55, retailPrice: 70, unit: 'Unit', stock: 250, image: '/assets/products/egg-bun.webp', active: true },
  { id: 'p-11', code: 'BUN-006', name: 'Jam Bun', nameSi: 'ජෑම් බනිස්', category: 'Buns', productionCost: 36, sellingPrice: 60, retailPrice: 75, unit: 'Unit', stock: 210, image: '/assets/products/cream-bun.webp', active: true },
  { id: 'p-12', code: 'BUN-007', name: 'Coconut Bun', nameSi: 'කිඹුලා බනිස්', category: 'Buns', productionCost: 32, sellingPrice: 55, retailPrice: 65, unit: 'Unit', stock: 290, image: '/assets/products/cream-bun.webp', active: true },
  { id: 'p-13', code: 'BUN-008', name: 'Seeni Sambol Bun', nameSi: 'සීනි සම්බෝල බනිස්', category: 'Buns', productionCost: 44, sellingPrice: 70, retailPrice: 85, unit: 'Unit', stock: 330, image: '/assets/products/fish-bun.webp', active: true },
  { id: 'p-14', code: 'BUN-009', name: 'Vegetable Bun', nameSi: 'එළවළු බනිස්', category: 'Buns', productionCost: 40, sellingPrice: 65, retailPrice: 80, unit: 'Unit', stock: 270, image: '/assets/products/fish-bun.webp', active: true },
  { id: 'p-15', code: 'BUN-010', name: 'Chicken Bun', nameSi: 'චිකන් බනිස්', category: 'Buns', productionCost: 70, sellingPrice: 110, retailPrice: 130, unit: 'Unit', stock: 190, image: '/assets/products/egg-bun.webp', active: true },
  { id: 'p-16', code: 'BUN-011', name: 'Hot Dog Bun', nameSi: 'හොට් ඩෝග් බනිස්', category: 'Buns', productionCost: 50, sellingPrice: 80, retailPrice: 95, unit: 'Unit', stock: 160, image: '/assets/products/sausage-bun.webp', active: true },
  { id: 'p-17', code: 'CAK-001', name: 'Butter Cake', nameSi: 'බටර් කේක්', category: 'Cakes', productionCost: 260, sellingPrice: 380, retailPrice: 450, unit: '500g', stock: 95, image: '/assets/products/butter-cake.webp', active: true },
  { id: 'p-18', code: 'CAK-002', name: 'Chocolate Cake', nameSi: 'චොකලට් කේක්', category: 'Cakes', productionCost: 340, sellingPrice: 500, retailPrice: 580, unit: '500g', stock: 75, image: '/assets/products/chocolate-cake.webp', active: true },
  { id: 'p-19', code: 'CAK-003', name: 'Swiss Roll', nameSi: 'ස්විස් රෝල්', category: 'Cakes', productionCost: 190, sellingPrice: 280, retailPrice: 330, unit: 'Pack', stock: 110, image: '/assets/products/swiss-roll.webp', active: true },
  { id: 'p-20', code: 'CAK-004', name: 'Cupcake', nameSi: 'කප්කේක්', category: 'Sweet Items', productionCost: 55, sellingPrice: 90, retailPrice: 110, unit: 'Unit', stock: 140, image: '/assets/products/butter-cake.webp', active: true },
  { id: 'p-21', code: 'RNP-001', name: 'Fish Roll', nameSi: 'මාළු රෝල්', category: 'Rolls & Pastries', productionCost: 48, sellingPrice: 75, retailPrice: 90, unit: 'Unit', stock: 340, image: '/assets/products/fish-roll.webp', active: true },
  { id: 'p-22', code: 'RNP-002', name: 'Vegetable Roll', nameSi: 'එළවළු රෝල්', category: 'Rolls & Pastries', productionCost: 42, sellingPrice: 65, retailPrice: 80, unit: 'Unit', stock: 260, image: '/assets/products/fish-roll.webp', active: true },
  { id: 'p-23', code: 'RNP-003', name: 'Chicken Pastry', nameSi: 'චිකන් පේස්ට්‍රි', category: 'Rolls & Pastries', productionCost: 62, sellingPrice: 95, retailPrice: 120, unit: 'Unit', stock: 240, image: '/assets/products/chicken-pastry.webp', active: true },
  { id: 'p-24', code: 'RNP-004', name: 'Vegetable Pastry', nameSi: 'එළවළු පේස්ට්‍රි', category: 'Rolls & Pastries', productionCost: 48, sellingPrice: 75, retailPrice: 95, unit: 'Unit', stock: 220, image: '/assets/products/chicken-pastry.webp', active: true },
  { id: 'p-25', code: 'SWT-001', name: 'Doughnut', nameSi: 'ඩෝනට්', category: 'Sweet Items', productionCost: 52, sellingPrice: 85, retailPrice: 110, unit: 'Unit', stock: 190, image: '/assets/products/doughnut.webp', active: true },
];

export const SEED_DISTRIBUTORS: Distributor[] = [
  {
    id: 'dist-1',
    code: 'DST-01',
    name: 'Kasun Perera',
    nameSi: 'කසුන් පෙරේරා',
    phone: '+94 77 412 8830',
    vehicleNo: 'SG LB-4821',
    routeIds: ['route-1', 'route-2'],
    active: true,
  },
  {
    id: 'dist-2',
    code: 'DST-02',
    name: 'Nimal Jayasinghe',
    nameSi: 'නිමල් ජයසිංහ',
    phone: '+94 71 589 3412',
    vehicleNo: 'SG LC-1904',
    routeIds: ['route-3', 'route-4'],
    active: true,
  },
];

export const SEED_ROUTES: Route[] = [
  { id: 'route-1', code: 'RT-01', name: 'Theppanawa – Kuruwita Town', nameSi: 'තෙප්පනාව – කුරුවිට නගරය', distributorId: 'dist-1', description: 'Main morning loop covering Kuruwita town groceries & cafes' },
  { id: 'route-2', code: 'RT-02', name: 'Kuruwita – Erathna Road', nameSi: 'කුරුවිට – එරත්න මාර්ගය', distributorId: 'dist-1', description: 'Village retail shops along Erathna junction' },
  { id: 'route-3', code: 'RT-03', name: 'Theppanawa – Higgashena', nameSi: 'තෙප්පනාව – හිග්ගස්හේන', distributorId: 'dist-2', description: 'Higgashena, Batugedara & Ratnapura border shops' },
  { id: 'route-4', code: 'RT-04', name: 'Kuruwita – Parakaduwa', nameSi: 'කුරුවිට – පරකඩුව', distributorId: 'dist-2', description: 'A4 highway roadside bakeries & superettes' },
];

export const SEED_SHOPS: Shop[] = [
  { id: 'shop-1', code: 'SH-01', name: 'Samanala Stores', ownerName: 'Bandula Silva', phone: '077 210 1101', address: 'Main St, Kuruwita', routeId: 'route-1', distributorId: 'dist-1', creditLimit: 40000, outstandingBalance: 0, active: true },
  { id: 'shop-2', code: 'SH-02', name: 'Lanka Super Grocery', ownerName: 'Ranjith Fernando', phone: '077 210 1102', address: 'Bus Stand Rd, Kuruwita', routeId: 'route-1', distributorId: 'dist-1', creditLimit: 60000, outstandingBalance: 0, active: true },
  { id: 'shop-3', code: 'SH-03', name: 'Theppanawa Bakers Point', ownerName: 'Nadeesha Kumari', phone: '071 210 1103', address: 'Theppanawa Junction', routeId: 'route-1', distributorId: 'dist-1', creditLimit: 35000, outstandingBalance: 0, active: true },
  { id: 'shop-4', code: 'SH-04', name: 'Rathna Food Corner', ownerName: 'Pradeep Kumara', phone: '076 210 1104', address: 'Station Rd, Kuruwita', routeId: 'route-1', distributorId: 'dist-1', creditLimit: 25000, outstandingBalance: 0, active: true },
  { id: 'shop-5', code: 'SH-05', name: 'New Wijaya Stores', ownerName: 'Wijaya Ratnayake', phone: '077 210 1105', address: 'Hospital Rd, Kuruwita', routeId: 'route-1', distributorId: 'dist-1', creditLimit: 30000, outstandingBalance: 0, active: true },
  { id: 'shop-6', code: 'SH-06', name: 'Erathna Tea & Mart', ownerName: 'Suresh Bandara', phone: '071 210 1106', address: 'Erathna Rd, Kuruwita', routeId: 'route-2', distributorId: 'dist-1', creditLimit: 25000, outstandingBalance: 0, active: true },
  { id: 'shop-7', code: 'SH-07', name: 'Kiriella Mini Super', ownerName: 'Gamini Dissanayake', phone: '077 210 1107', address: '2nd Mile Post, Erathna', routeId: 'route-2', distributorId: 'dist-1', creditLimit: 45000, outstandingBalance: 0, active: true },
  { id: 'shop-8', code: 'SH-08', name: 'Sudarmika Grocery', ownerName: 'Sudarmika Perera', phone: '070 210 1108', address: 'Udakarawita Junction', routeId: 'route-2', distributorId: 'dist-1', creditLimit: 20000, outstandingBalance: 0, active: true },
  { id: 'shop-9', code: 'SH-09', name: 'Hiru Bakery & Tea', ownerName: 'Dinesh Wijesinghe', phone: '076 210 1109', address: 'Delgamuwa Rd', routeId: 'route-2', distributorId: 'dist-1', creditLimit: 30000, outstandingBalance: 0, active: true },
  { id: 'shop-10', code: 'SH-10', name: 'Sirisena Traders', ownerName: 'M. Sirisena', phone: '077 210 1110', address: 'Erathna Town', routeId: 'route-2', distributorId: 'dist-1', creditLimit: 35000, outstandingBalance: 0, active: true },
  { id: 'shop-11', code: 'SH-11', name: 'Higgashena Super Mart', ownerName: 'Chaminda Jayalal', phone: '077 320 2201', address: 'Higgashena Main Rd', routeId: 'route-3', distributorId: 'dist-2', creditLimit: 50000, outstandingBalance: 0, active: true },
  { id: 'shop-12', code: 'SH-12', name: 'Batugedara Stores', ownerName: 'Upali Senanayake', phone: '071 320 2202', address: 'Batugedara Junction', routeId: 'route-3', distributorId: 'dist-2', creditLimit: 40000, outstandingBalance: 0, active: true },
  { id: 'shop-13', code: 'SH-13', name: 'Ruhunu Food City', ownerName: 'Roshan Mendis', phone: '076 320 2203', address: 'New Town Border', routeId: 'route-3', distributorId: 'dist-2', creditLimit: 70000, outstandingBalance: 0, active: true },
  { id: 'shop-14', code: 'SH-14', name: 'Lakmal Tea Room', ownerName: 'Lakmal Gunasekara', phone: '077 320 2204', address: 'School Lane, Higgashena', routeId: 'route-3', distributorId: 'dist-2', creditLimit: 20000, outstandingBalance: 0, active: true },
  { id: 'shop-15', code: 'SH-15', name: 'Amaya Grocery Shop', ownerName: 'Amaya Ranasinghe', phone: '071 320 2205', address: 'Kospelawinna Rd', routeId: 'route-3', distributorId: 'dist-2', creditLimit: 25000, outstandingBalance: 0, active: true },
  { id: 'shop-16', code: 'SH-16', name: 'Parakaduwa City Mart', ownerName: 'Sarath Wickramasinghe', phone: '077 320 2206', address: 'A4 Highway, Parakaduwa', routeId: 'route-4', distributorId: 'dist-2', creditLimit: 55000, outstandingBalance: 0, active: true },
  { id: 'shop-17', code: 'SH-17', name: 'Malini Food Corner', ownerName: 'Malini De Silva', phone: '070 320 2207', address: 'Eheliyagoda Border', routeId: 'route-4', distributorId: 'dist-2', creditLimit: 30000, outstandingBalance: 0, active: true },
  { id: 'shop-18', code: 'SH-18', name: 'A4 Express Café', ownerName: 'Nuwan Pathirana', phone: '076 320 2208', address: 'Parakaduwa Junction', routeId: 'route-4', distributorId: 'dist-2', creditLimit: 45000, outstandingBalance: 0, active: true },
  { id: 'shop-19', code: 'SH-19', name: 'Jayasiri Stores', ownerName: 'T. Jayasiri', phone: '077 320 2209', address: 'Pussella Rd', routeId: 'route-4', distributorId: 'dist-2', creditLimit: 25000, outstandingBalance: 0, active: true },
  { id: 'shop-20', code: 'SH-20', name: 'Golden Loaf Retailer', ownerName: 'Tharindu Ekanayake', phone: '071 320 2210', address: 'Kuruwita Bypass', routeId: 'route-4', distributorId: 'dist-2', creditLimit: 35000, outstandingBalance: 0, active: true },
];

export const SEED_DISCOUNTS: DiscountRule[] = [
  {
    id: 'disc-1',
    productId: 'p-1', // White Bread Loaf
    type: 'fixed',
    value: 10,
    startDate: '2026-12-01',
    endDate: '2027-01-31',
    active: true,
    note: 'Seasonal wholesale promo: Rs.10 off standard bread (Effective Rs.140, Cost Rs.100)',
    createdAt: '2026-12-01T08:00:00+05:30',
    updatedAt: '2026-12-01T08:00:00+05:30',
  },
  {
    id: 'disc-2',
    productId: 'p-6', // Fish Bun
    shopId: 'shop-2', // Lanka Super Grocery VIP override
    type: 'percentage',
    value: 10,
    startDate: '2026-12-01',
    endDate: '2027-03-31',
    active: true,
    note: 'VIP shop override for Lanka Super Grocery (10% off fish buns)',
    createdAt: '2026-12-01T08:00:00+05:30',
    updatedAt: '2026-12-01T08:00:00+05:30',
  },
  {
    id: 'disc-3',
    productId: 'p-17', // Butter Cake
    type: 'fixed',
    value: 20,
    startDate: '2026-12-15',
    endDate: '2027-01-15',
    active: true,
    note: 'Year-end festive cake promotion',
    createdAt: '2026-12-15T08:00:00+05:30',
    updatedAt: '2026-12-15T08:00:00+05:30',
  },
];

export function createInitialSeedState(): ERPState {
  const deliveries: DeliveryInvoice[] = [];
  const returns: ReturnNote[] = [];
  const payments: PaymentRecord[] = [];
  const productions: ProductionRecord[] = [];
  const stockLoadings: StockLoadingNote[] = [];
  const settlements: DailySettlement[] = [];
  const stockMovements: StockMovement[] = [];
  const purchases: PurchaseRecord[] = [];

  const shopBalances: Record<string, number> = {};
  SEED_SHOPS.forEach((s) => (shopBalances[s.id] = 0));

  let invSeq = 1001;
  let retSeq = 2001;
  let paySeq = 3001;
  let prodSeq = 4001;
  let loadSeq = 5001;
  let setSeq = 6001;

  // Generate 30 days of realistic, fully reconciled historical transactions
  for (let daysAgo = 29; daysAgo >= 0; daysAgo--) {
    const date = formatOffsetDate(daysAgo);
    const isToday = daysAgo === 0;

    // Daily production (top 8 staple products per day)
    const dailyProdItems = [
      { id: 'p-1', qty: 240 + (daysAgo % 5) * 15 },
      { id: 'p-2', qty: 100 + (daysAgo % 4) * 10 },
      { id: 'p-3', qty: 260 + (daysAgo % 6) * 20 },
      { id: 'p-6', qty: 300 + (daysAgo % 5) * 20 },
      { id: 'p-7', qty: 160 + (daysAgo % 3) * 15 },
      { id: 'p-9', qty: 180 + (daysAgo % 4) * 15 },
      { id: 'p-21', qty: 170 + (daysAgo % 5) * 10 },
      { id: 'p-17', qty: 35 + (daysAgo % 3) * 5 },
    ];

    for (const dp of dailyProdItems) {
      const p = SEED_PRODUCTS.find((x) => x.id === dp.id)!;
      const totalCost = roundCurrency(dp.qty * p.productionCost);
      productions.push({
        id: `prod-${prodSeq}`,
        batchNo: `B-${date.replace(/-/g, '')}-${prodSeq}`,
        date,
        productId: p.id,
        productName: p.name,
        quantity: dp.qty,
        unitProductionCost: p.productionCost,
        totalCost,
        notes: 'Morning main oven batch',
        createdAt: `${date}T04:30:00+05:30`,
      });
      prodSeq++;
    }

    // Morning stock loading notes for both distributors
    for (const dist of SEED_DISTRIBUTORS) {
      const loadLines = dailyProdItems.map((dp) => {
        const p = SEED_PRODUCTS.find((x) => x.id === dp.id)!;
        const share = dist.id === 'dist-1' ? 0.52 : 0.48;
        const qty = Math.round(dp.qty * share);
        return {
          productId: p.id,
          productName: p.name,
          quantity: qty,
          unitProductionCost: p.productionCost,
          unitSellingPrice: p.sellingPrice,
        };
      });

      const totalProductionCost = roundCurrency(
        loadLines.reduce((s, l) => s + l.quantity * l.unitProductionCost, 0)
      );
      const totalSellingValue = roundCurrency(
        loadLines.reduce((s, l) => s + l.quantity * l.unitSellingPrice, 0)
      );

      stockLoadings.push({
        id: `load-${loadSeq}`,
        noteNo: `LD-${loadSeq}`,
        date,
        time: dist.id === 'dist-1' ? '06:00' : '06:15',
        distributorId: dist.id,
        lines: loadLines,
        totalProductionCost,
        totalSellingValue,
        status: isToday ? 'active' : 'settled',
        createdAt: `${date}T06:00:00+05:30`,
      });
      loadSeq++;
    }

    // Create 4 representative deliveries per day (2 per distributor)
    const dayInvoices: DeliveryInvoice[] = [];
    const dayReturns: ReturnNote[] = [];
    const dayPayments: PaymentRecord[] = [];

    for (let i = 0; i < 4; i++) {
      const dist = i < 2 ? SEED_DISTRIBUTORS[0] : SEED_DISTRIBUTORS[1];
      const pool = SEED_SHOPS.filter((s) => s.distributorId === dist.id);
      const shop = pool[(daysAgo * 2 + i) % pool.length];

      const prodSelection = [
        { p: SEED_PRODUCTS[0], qty: 25 + ((daysAgo + i) % 15) }, // White bread
        { p: SEED_PRODUCTS[2], qty: 20 + ((daysAgo + i * 2) % 10) }, // Roast bread
        { p: SEED_PRODUCTS[5], qty: 30 + ((daysAgo + i) % 12) }, // Fish bun
        { p: SEED_PRODUCTS[8], qty: 18 + (i % 8) }, // Cream bun
        { p: SEED_PRODUCTS[20], qty: 15 + ((daysAgo + i) % 10) }, // Fish roll
      ];
      if (i % 2 === 0) {
        prodSelection.push({ p: SEED_PRODUCTS[16], qty: 4 + (daysAgo % 3) }); // Butter cake
      }

      const lines = prodSelection.map((item) => {
        const eff = resolveEffectivePrice(item.p, SEED_DISCOUNTS, date, shop.id);
        return buildDeliveryLine(item.p, item.qty, eff);
      });

      const grossTotal = roundCurrency(lines.reduce((s, l) => s + l.grossLineTotal, 0));
      const totalDiscount = roundCurrency(lines.reduce((s, l) => s + l.discountLineTotal, 0));
      const invoiceSubtotal = roundCurrency(grossTotal - totalDiscount);
      const totalProductionCost = roundCurrency(
        lines.reduce((s, l) => s + l.unitProductionCost * l.quantity, 0)
      );

      const invId = `inv-${invSeq}`;
      const invNo = `INV-${invSeq}`;
      invSeq++;

      // Decide returns on ~60% of invoices (Evening Returns)
      let returnDeduction = 0;
      if ((daysAgo + i) % 3 !== 0) {
        const breadLine = lines[0];
        const bunLine = lines[2];
        const rQtyBread = Math.min(breadLine.quantity, 2 + ((daysAgo + i) % 4));
        const rQtyBun = Math.min(bunLine.quantity, 3 + (i % 3));

        const cls1: ReturnClassification =
          (daysAgo + i) % 5 === 0 ? 'unsold_reusable' : (daysAgo + i) % 4 === 0 ? 'damaged' : 'unsold_non_reusable';
        const cls2: ReturnClassification =
          (daysAgo + i) % 6 === 0 ? 'pending_inspection' : 'expired';

        const rLines = [
          {
            productId: breadLine.productId,
            productName: breadLine.productName,
            quantity: rQtyBread,
            classification: cls1,
            originalEffectiveUnitPrice: breadLine.effectiveUnitPrice,
            originalStandardUnitPrice: breadLine.standardUnitPrice,
            originalUnitDiscount: breadLine.unitDiscountAmount,
            originalUnitProductionCost: breadLine.unitProductionCost,
            customerAdjustment: roundCurrency(rQtyBread * breadLine.effectiveUnitPrice),
            productionCostValue: roundCurrency(rQtyBread * breadLine.unitProductionCost),
            writeOffLoss: isWriteOffClassification(cls1)
              ? roundCurrency(rQtyBread * breadLine.unitProductionCost)
              : 0,
          },
          {
            productId: bunLine.productId,
            productName: bunLine.productName,
            quantity: rQtyBun,
            classification: cls2,
            originalEffectiveUnitPrice: bunLine.effectiveUnitPrice,
            originalStandardUnitPrice: bunLine.standardUnitPrice,
            originalUnitDiscount: bunLine.unitDiscountAmount,
            originalUnitProductionCost: bunLine.unitProductionCost,
            customerAdjustment: roundCurrency(rQtyBun * bunLine.effectiveUnitPrice),
            productionCostValue: roundCurrency(rQtyBun * bunLine.unitProductionCost),
            writeOffLoss: isWriteOffClassification(cls2)
              ? roundCurrency(rQtyBun * bunLine.unitProductionCost)
              : 0,
          },
        ];

        breadLine.returnedQty = rQtyBread;
        bunLine.returnedQty = rQtyBun;

        const totalAdj = roundCurrency(rLines.reduce((s, l) => s + l.customerAdjustment, 0));
        const totalProdRet = roundCurrency(rLines.reduce((s, l) => s + l.productionCostValue, 0));
        const totalWriteOff = roundCurrency(rLines.reduce((s, l) => s + l.writeOffLoss, 0));
        returnDeduction = totalAdj;

        const retNote: ReturnNote = {
          id: `ret-${retSeq}`,
          returnNo: `RET-${retSeq}`,
          date,
          time: '17:30',
          distributorId: dist.id,
          shopId: shop.id,
          invoiceId: invId,
          invoiceNo: invNo,
          lines: rLines,
          totalCustomerAdjustment: totalAdj,
          totalProductionCostReturned: totalProdRet,
          totalWriteOffLoss: totalWriteOff,
          notes: 'Evening shop return collection',
          createdAt: `${date}T17:30:00+05:30`,
        };
        returns.push(retNote);
        dayReturns.push(retNote);
        retSeq++;
      }

      const netPayable = roundCurrency(invoiceSubtotal - returnDeduction);
      const isCredit = daysAgo <= 5 && i === 3;
      const isPartial = daysAgo <= 10 && i === 2;
      const amountPaid = isCredit
        ? 0
        : isPartial
          ? roundCurrency(netPayable * 0.55)
          : netPayable;
      const balanceDue = roundCurrency(netPayable - amountPaid);

      const inv: DeliveryInvoice = {
        id: invId,
        invoiceNo: invNo,
        date,
        time: `0${7 + i}:15`,
        distributorId: dist.id,
        shopId: shop.id,
        routeId: shop.routeId,
        lines,
        grossTotal,
        totalDiscount,
        invoiceSubtotal,
        returnDeduction,
        netPayable,
        amountPaid,
        balanceDue,
        paymentMethod: isCredit ? 'credit' : isPartial ? 'partial' : 'cash',
        totalProductionCost,
        createdAt: `${date}T0${7 + i}:15:00+05:30`,
      };

      deliveries.push(inv);
      dayInvoices.push(inv);
      shopBalances[shop.id] = roundCurrency((shopBalances[shop.id] || 0) + balanceDue);

      if (amountPaid > 0) {
        const pay: PaymentRecord = {
          id: `pay-${paySeq}`,
          receiptNo: `RCP-${paySeq}`,
          date,
          time: isPartial ? '18:00' : `0${7 + i}:20`,
          shopId: shop.id,
          distributorId: dist.id,
          invoiceId: inv.id,
          invoiceNo: inv.invoiceNo,
          amount: amountPaid,
          method: i === 1 && daysAgo % 4 === 0 ? 'bank_transfer' : 'cash',
          reference: i === 1 && daysAgo % 4 === 0 ? `BT-${date.slice(5)}-${paySeq}` : undefined,
          createdAt: `${date}T12:00:00+05:30`,
        };
        payments.push(pay);
        dayPayments.push(pay);
        paySeq++;
      }
    }

    // Create completed daily settlements for past days (leave today open for live demo!)
    if (!isToday) {
      for (const dist of SEED_DISTRIBUTORS) {
        const dInvs = dayInvoices.filter((x) => x.distributorId === dist.id);
        const dRets = dayReturns.filter((x) => x.distributorId === dist.id);
        const dPays = dayPayments.filter((x) => x.distributorId === dist.id && x.method === 'cash');
        const deliveredQty = dInvs.reduce((s, inv) => s + inv.lines.reduce((a, l) => a + l.quantity, 0), 0);
        const retQty = dRets.reduce((s, r) => s + r.lines.reduce((a, l) => a + l.quantity, 0), 0);
        const grossVal = roundCurrency(dInvs.reduce((s, inv) => s + inv.grossTotal, 0));
        const discVal = roundCurrency(dInvs.reduce((s, inv) => s + inv.totalDiscount, 0));
        const retVal = roundCurrency(dRets.reduce((s, r) => s + r.totalCustomerAdjustment, 0));
        const netRev = roundCurrency(grossVal - discVal - retVal);
        const cashCollected = roundCurrency(dPays.reduce((s, p) => s + p.amount, 0));
        const creditSales = roundCurrency(dInvs.reduce((s, inv) => s + inv.balanceDue, 0));
        const retCostLoss = roundCurrency(dRets.reduce((s, r) => s + r.totalWriteOffLoss, 0));

        settlements.push({
          id: `set-${setSeq}`,
          settlementNo: `STL-${setSeq}`,
          date,
          distributorId: dist.id,
          loadedQty: deliveredQty + 25,
          deliveredQty,
          returnedFromShopsQty: retQty,
          remainingVanQty: 25,
          stockReturnedToBakeryQty: 25,
          grossDistributionValue: grossVal,
          totalDiscounts: discVal,
          returnNoteValue: retVal,
          netSalesRevenue: netRev,
          cashSales: cashCollected,
          creditSales,
          creditPaymentsCollected: 0,
          expectedCash: cashCollected,
          actualCash: cashCollected,
          cashDifference: 0,
          returnProductionCostLoss: retCostLoss,
          status: 'completed',
          notes: 'Evening van reconciliation completed',
          createdAt: `${date}T19:15:00+05:30`,
        });
        setSeq++;
      }
    }
  }

  // Sample bakery expenses/purchases (for Purchase Report — NOT double-counted in COGS profit)
  const samplePurchases: PurchaseRecord[] = [
    { id: 'pur-1', purchaseNo: 'PUR-101', date: formatOffsetDate(12), supplier: 'Prima Ceylon Flour', category: 'Raw Materials', description: 'Wheat flour 50kg × 12 bags', amount: 118800, paymentMethod: 'bank_transfer', createdAt: `${formatOffsetDate(12)}T10:00:00+05:30` },
    { id: 'pur-2', purchaseNo: 'PUR-102', date: formatOffsetDate(8), supplier: 'Kuruwita LPG Traders', category: 'Utilities & Fuel', description: 'Commercial oven gas cylinders', amount: 46500, paymentMethod: 'cash', createdAt: `${formatOffsetDate(8)}T11:30:00+05:30` },
    { id: 'pur-3', purchaseNo: 'PUR-103', date: formatOffsetDate(5), supplier: 'Lanka Sugar Co.', category: 'Raw Materials', description: 'Refined white sugar & yeast', amount: 34200, paymentMethod: 'cash', createdAt: `${formatOffsetDate(5)}T09:15:00+05:30` },
    { id: 'pur-4', purchaseNo: 'PUR-104', date: formatOffsetDate(2), supplier: 'Ratnapura Packaging', category: 'Packaging', description: 'Bread polythene bags & cake boxes', amount: 19800, paymentMethod: 'bank_transfer', createdAt: `${formatOffsetDate(2)}T14:00:00+05:30` },
    { id: 'pur-5', purchaseNo: 'PUR-105', date: TODAY, supplier: 'Ceypetco Kuruwita', category: 'Transport Fuel', description: 'Delivery vans diesel refill', amount: 14500, paymentMethod: 'cash', createdAt: `${TODAY}T06:45:00+05:30` },
  ];
  purchases.push(...samplePurchases);

  // Give both distributors healthy live van stock for immediate demo testing on Today!
  const distributorStock: Record<string, Record<string, number>> = {
    'dist-1': {
      'p-1': 120, 'p-2': 50, 'p-3': 110, 'p-6': 130, 'p-7': 80,
      'p-8': 60, 'p-9': 85, 'p-17': 20, 'p-18': 15, 'p-21': 90, 'p-23': 55, 'p-25': 40,
    },
    'dist-2': {
      'p-1': 100, 'p-2': 45, 'p-3': 95, 'p-6': 110, 'p-7': 65,
      'p-8': 50, 'p-9': 75, 'p-17': 16, 'p-18': 12, 'p-21': 70, 'p-23': 45, 'p-25': 35,
    },
  };

  // Seed initial stock movement log
  stockMovements.push(
    { id: 'mv-1', date: TODAY, productId: 'p-1', productName: 'White Bread Loaf', bucket: 'bakery', changeQty: 240, type: 'production', referenceNo: `B-${TODAY.replace(/-/g, '')}`, reason: 'Daily morning production', createdAt: `${TODAY}T04:30:00+05:30` },
    { id: 'mv-2', date: TODAY, productId: 'p-1', productName: 'White Bread Loaf', bucket: 'distributor_1', changeQty: 120, type: 'loading', referenceNo: 'LD-5059', reason: 'Morning stock load to Kasun Perera', createdAt: `${TODAY}T06:00:00+05:30` },
    { id: 'mv-3', date: TODAY, productId: 'p-6', productName: 'Fish Bun', bucket: 'distributor_2', changeQty: 110, type: 'loading', referenceNo: 'LD-5060', reason: 'Morning stock load to Nimal Jayasinghe', createdAt: `${TODAY}T06:15:00+05:30` },
  );

  const shopsWithBalances = SEED_SHOPS.map((s) => ({
    ...s,
    outstandingBalance: shopBalances[s.id] || 0,
  }));

  return {
    version: 1,
    products: SEED_PRODUCTS,
    discountRules: SEED_DISCOUNTS,
    distributors: SEED_DISTRIBUTORS,
    routes: SEED_ROUTES,
    shops: shopsWithBalances,
    productions,
    stockLoadings,
    deliveries,
    returns,
    payments,
    purchases,
    settlements,
    stockMovements,
    inventoryBuckets: {
      reusableReturn: { 'p-1': 14, 'p-6': 22, 'p-9': 10 },
      pendingInspection: { 'p-6': 12, 'p-3': 8 },
      damagedExpired: { 'p-1': 9, 'p-6': 16, 'p-21': 5 },
      distributorStock,
    },
    settings: {
      businessName: 'Dilan Bake House',
      tagline: 'Freshness Baked Daily in Kuruwita',
      address: 'Theppanawa, Kuruwita, Sri Lanka',
      phone: '+94 76 287 2760',
      email: 'orders@dilanbakehouse.lk',
      currency: 'LKR',
      timezone: 'Asia/Colombo',
      invoiceFooter: 'Thank you for your business! Demonstration data powered by Harsh Apex Digital Solutions.',
      showLogoOnInvoice: true,
      defaultPrinterFormat: '80mm',
      language: 'en',
      theme: 'light',
      activeRole: 'admin',
      activeDistributorId: 'dist-1',
      logoUrl: '/assets/branding/dilan-bake-house-logo.png',
    },
  };
}
