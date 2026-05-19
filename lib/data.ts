import {
  BarChart3,
  BriefcaseBusiness,
  ClipboardList,
  CreditCard,
  HandCoins,
  LayoutDashboard,
  PackageSearch,
  ReceiptText,
  Users,
} from "lucide-react";

export type UserRole = "Admin" | "Kasir" | "Owner" | "Karyawan";
export type OrderStatus =
  | "Received"
  | "Washing"
  | "Ironing"
  | "Completed"
  | "PickedUp"
  | "Canceled";
export type PaymentStatus = "Unpaid" | "Partial" | "Paid";
export type ProductType = "Kiloan" | "Satuan";
export type ServiceOptionId = "express-6h" | "fast-24h" | "regular-3d";

export interface Customer {
  id: string;
  name: string;
  phone: string;
  address: string;
  tag: string;
}

export interface Product {
  id: string;
  name: string;
  type: ProductType;
  price: number;
  unitLabel: string;
  imageUrl?: string;
  turnaround: string;
}

export interface ServiceOption {
  id: ServiceOptionId;
  label: string;
  turnaround: string;
  multiplier: number;
  accent: string;
}

export interface AppUser {
  id: string;
  username: string;
  name: string;
  role: UserRole;
  shift: string;
  status: "Active" | "Break" | "Off";
}

export interface OrderItem {
  productId: string;
  name: string;
  quantity: number;
  price: number;
  subtotal: number;
  unitLabel: string;
}

export interface LaundryOrder {
  id: string;
  invoiceNo: string;
  customerId: string;
  customerName: string;
  createdAt: string;
  dueDate: string;
  cashier: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  notes: string;
  amountPaid: number;
  totalAmount: number;
  totalWeight: number;
  items: OrderItem[];
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  invoiceNo: string;
  customerName: string;
  amount: number;
  date: string;
  method: "Cash" | "Transfer" | "QRIS";
  kind: "DP" | "Pelunasan" | "Full";
  status: PaymentStatus;
  cashier: string;
  remainingBalance: number;
}

export interface ExpenseRecord {
  id: string;
  category: "Listrik" | "Air" | "Gaji" | "Sabun" | "Maintenance";
  amount: number;
  date: string;
  note: string;
  createdBy: string;
}

export interface AttendanceRecord {
  id: string;
  userId: string;
  employeeName: string;
  role: UserRole;
  date: string;
  clockIn: string;
  clockOut?: string;
  photoLabel: string;
  status: "On Time" | "Late" | "Completed";
  location: string;
}

export interface NavigationItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  roles: UserRole[];
  group: "Overview" | "Operasional" | "Data";
}

export const orderFlow: OrderStatus[] = [
  "Received",
  "Washing",
  "Ironing",
  "Completed",
  "PickedUp",
  "Canceled",
];

export const navigationItems: NavigationItem[] = [
  {
    href: "/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    roles: ["Admin", "Kasir", "Owner"],
    group: "Overview",
  },
  {
    href: "/orders",
    label: "Order Laundry",
    icon: ClipboardList,
    roles: ["Admin", "Kasir"],
    group: "Operasional",
  },
  {
    href: "/payments",
    label: "Pembayaran",
    icon: CreditCard,
    roles: ["Admin", "Kasir"],
    group: "Operasional",
  },
  {
    href: "/expenses",
    label: "Expenses",
    icon: HandCoins,
    roles: ["Admin"],
    group: "Operasional",
  },
  {
    href: "/reports/financial",
    label: "Financial Report",
    icon: BarChart3,
    roles: ["Admin", "Owner"],
    group: "Overview",
  },
  {
    href: "/reports/orders",
    label: "Order Report",
    icon: ReceiptText,
    roles: ["Admin", "Owner"],
    group: "Overview",
  },
  {
    href: "/master/customers",
    label: "Master Customer",
    icon: Users,
    roles: ["Admin"],
    group: "Data",
  },
  {
    href: "/master/products",
    label: "Master Product",
    icon: PackageSearch,
    roles: ["Admin"],
    group: "Data",
  },
  {
    href: "/master/users",
    label: "Master User",
    icon: BriefcaseBusiness,
    roles: ["Admin"],
    group: "Data",
  },
  {
    href: "/attendance",
    label: "Absensi",
    icon: Users,
    roles: ["Admin", "Karyawan"],
    group: "Operasional",
  },
  {
    href: "/attendance/history",
    label: "Riwayat Absensi",
    icon: ReceiptText,
    roles: ["Admin", "Owner", "Karyawan"],
    group: "Data",
  },
];

export const customers: Customer[] = [
  {
    id: "cust-1",
    name: "Maya Putri",
    phone: "0812-2233-8891",
    address: "Jl. Melati Indah No. 18, Jakarta Selatan",
    tag: "Priority",
  },
  {
    id: "cust-2",
    name: "Budi Santosa",
    phone: "0813-8111-4456",
    address: "Jl. Cempaka Raya Blok D2, Jakarta Timur",
    tag: "Corporate",
  },
  {
    id: "cust-3",
    name: "Rani Prameswari",
    phone: "0821-9990-1122",
    address: "Apartemen Skyview Tower B 12-03",
    tag: "Express",
  },
  {
    id: "cust-4",
    name: "Arga Wijaya",
    phone: "0819-7810-7788",
    address: "Komplek Puri Elok Kav 19, Bekasi",
    tag: "Member",
  },
  {
    id: "cust-5",
    name: "Nadira Azzahra",
    phone: "0856-4411-5512",
    address: "Jl. Kamboja No. 22, Depok",
    tag: "Regular",
  },
  {
    id: "cust-6",
    name: "Rizky Fadlan",
    phone: "0877-1118-5521",
    address: "Jl. Kenari Permai No. 8, Tangerang",
    tag: "Regular",
  },
];

export const serviceOptions: ServiceOption[] = [
  {
    id: "express-6h",
    label: "Express 6 Jam",
    turnaround: "Selesai dalam 6 jam",
    multiplier: 1.5,
    accent: "border-amber-200 bg-amber-50 text-amber-700",
  },
  {
    id: "fast-24h",
    label: "24 Jam",
    turnaround: "Selesai dalam 24 jam",
    multiplier: 1,
    accent: "border-blue-200 bg-blue-50 text-blue-700",
  },
  {
    id: "regular-3d",
    label: "Reguler 3 Hari",
    turnaround: "Selesai dalam 3 hari",
    multiplier: 0.85,
    accent: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
];

export const products: Product[] = [
  {
    id: "prod-1",
    name: "Cuci Kering Lipat",
    type: "Kiloan",
    price: 9000,
    unitLabel: "/kg",
    imageUrl: "/images/laundry-kiloan.svg",
    turnaround: "24 jam",
  },
  {
    id: "prod-2",
    name: "Cuci Setrika",
    type: "Kiloan",
    price: 12000,
    unitLabel: "/kg",
    imageUrl: "/images/laundry-kiloan.svg",
    turnaround: "24 jam",
  },
  {
    id: "prod-3",
    name: "Express 6 Jam",
    type: "Kiloan",
    price: 18000,
    unitLabel: "/kg",
    imageUrl: "/images/laundry-kiloan.svg",
    turnaround: "6 jam",
  },
  {
    id: "prod-4",
    name: "Bed Cover",
    type: "Satuan",
    price: 45000,
    unitLabel: "/pcs",
    imageUrl: "/images/laundry-bedding.svg",
    turnaround: "2 hari",
  },
  {
    id: "prod-5",
    name: "Sepatu",
    type: "Satuan",
    price: 60000,
    unitLabel: "/pair",
    imageUrl: "/images/laundry-shoes.svg",
    turnaround: "3 hari",
  },
  {
    id: "prod-6",
    name: "Karpet Mini",
    type: "Satuan",
    price: 35000,
    unitLabel: "/pcs",
    imageUrl: "/images/laundry-bedding.svg",
    turnaround: "2 hari",
  },
];

export const users: AppUser[] = [
  {
    id: "user-1",
    username: "admin.blueclean",
    name: "Dewi Lestari",
    role: "Admin",
    shift: "08:00 - 17:00",
    status: "Active",
  },
  {
    id: "user-2",
    username: "kasir.mira",
    name: "Mira Amelia",
    role: "Kasir",
    shift: "09:00 - 18:00",
    status: "Active",
  },
  {
    id: "user-3",
    username: "owner.rama",
    name: "Rama Kurnia",
    role: "Owner",
    shift: "Flexible",
    status: "Active",
  },
  {
    id: "user-4",
    username: "staff.bagus",
    name: "Bagus Pradana",
    role: "Karyawan",
    shift: "07:00 - 16:00",
    status: "Active",
  },
  {
    id: "user-5",
    username: "staff.nisa",
    name: "Nisa Ramadhani",
    role: "Karyawan",
    shift: "11:00 - 20:00",
    status: "Break",
  },
];

export const orders: LaundryOrder[] = [
  {
    id: "order-1",
    invoiceNo: "INV-240417-001",
    customerId: "cust-1",
    customerName: "Maya Putri",
    createdAt: "2026-04-17T08:15:00+07:00",
    dueDate: "2026-04-18T17:00:00+07:00",
    cashier: "Mira Amelia",
    status: "Washing",
    paymentStatus: "Partial",
    notes: "Pisahkan pakaian putih dan warna.",
    amountPaid: 35000,
    totalAmount: 72000,
    totalWeight: 4,
    items: [
      {
        productId: "prod-2",
        name: "Cuci Setrika",
        quantity: 4,
        price: 12000,
        subtotal: 48000,
        unitLabel: "kg",
      },
      {
        productId: "prod-4",
        name: "Bed Cover",
        quantity: 1,
        price: 24000,
        subtotal: 24000,
        unitLabel: "pcs",
      },
    ],
  },
  {
    id: "order-2",
    invoiceNo: "INV-240417-002",
    customerId: "cust-3",
    customerName: "Rani Prameswari",
    createdAt: "2026-04-17T09:05:00+07:00",
    dueDate: "2026-04-17T16:00:00+07:00",
    cashier: "Mira Amelia",
    status: "Ironing",
    paymentStatus: "Paid",
    notes: "Layanan express untuk meeting besok pagi.",
    amountPaid: 54000,
    totalAmount: 54000,
    totalWeight: 3,
    items: [
      {
        productId: "prod-3",
        name: "Express 6 Jam",
        quantity: 3,
        price: 18000,
        subtotal: 54000,
        unitLabel: "kg",
      },
    ],
  },
  {
    id: "order-3",
    invoiceNo: "INV-240416-084",
    customerId: "cust-2",
    customerName: "Budi Santosa",
    createdAt: "2026-04-16T13:20:00+07:00",
    dueDate: "2026-04-17T13:20:00+07:00",
    cashier: "Dewi Lestari",
    status: "Completed",
    paymentStatus: "Paid",
    notes: "Laundry kantor untuk 2 tim sales.",
    amountPaid: 96000,
    totalAmount: 96000,
    totalWeight: 8,
    items: [
      {
        productId: "prod-1",
        name: "Cuci Kering Lipat",
        quantity: 8,
        price: 9000,
        subtotal: 72000,
        unitLabel: "kg",
      },
      {
        productId: "prod-6",
        name: "Karpet Mini",
        quantity: 2,
        price: 12000,
        subtotal: 24000,
        unitLabel: "pcs",
      },
    ],
  },
  {
    id: "order-4",
    invoiceNo: "INV-240416-081",
    customerId: "cust-4",
    customerName: "Arga Wijaya",
    createdAt: "2026-04-16T10:10:00+07:00",
    dueDate: "2026-04-18T10:10:00+07:00",
    cashier: "Mira Amelia",
    status: "Received",
    paymentStatus: "Unpaid",
    notes: "Sepatu sneakers warna putih.",
    amountPaid: 0,
    totalAmount: 60000,
    totalWeight: 0,
    items: [
      {
        productId: "prod-5",
        name: "Sepatu",
        quantity: 1,
        price: 60000,
        subtotal: 60000,
        unitLabel: "pair",
      },
    ],
  },
  {
    id: "order-5",
    invoiceNo: "INV-240415-066",
    customerId: "cust-5",
    customerName: "Nadira Azzahra",
    createdAt: "2026-04-15T15:30:00+07:00",
    dueDate: "2026-04-16T15:30:00+07:00",
    cashier: "Dewi Lestari",
    status: "PickedUp",
    paymentStatus: "Paid",
    notes: "Sudah dijemput driver apartemen.",
    amountPaid: 99000,
    totalAmount: 99000,
    totalWeight: 9,
    items: [
      {
        productId: "prod-1",
        name: "Cuci Kering Lipat",
        quantity: 6,
        price: 9000,
        subtotal: 54000,
        unitLabel: "kg",
      },
      {
        productId: "prod-2",
        name: "Cuci Setrika",
        quantity: 3,
        price: 15000,
        subtotal: 45000,
        unitLabel: "kg",
      },
    ],
  },
  {
    id: "order-6",
    invoiceNo: "INV-240415-060",
    customerId: "cust-6",
    customerName: "Rizky Fadlan",
    createdAt: "2026-04-15T11:05:00+07:00",
    dueDate: "2026-04-16T11:05:00+07:00",
    cashier: "Mira Amelia",
    status: "Canceled",
    paymentStatus: "Unpaid",
    notes: "Customer batal karena pindah jadwal.",
    amountPaid: 0,
    totalAmount: 36000,
    totalWeight: 3,
    items: [
      {
        productId: "prod-2",
        name: "Cuci Setrika",
        quantity: 3,
        price: 12000,
        subtotal: 36000,
        unitLabel: "kg",
      },
    ],
  },
];

export const payments: PaymentRecord[] = [
  {
    id: "pay-1",
    orderId: "order-1",
    invoiceNo: "INV-240417-001",
    customerName: "Maya Putri",
    amount: 35000,
    date: "2026-04-17T08:25:00+07:00",
    method: "QRIS",
    kind: "DP",
    status: "Partial",
    cashier: "Mira Amelia",
    remainingBalance: 37000,
  },
  {
    id: "pay-2",
    orderId: "order-2",
    invoiceNo: "INV-240417-002",
    customerName: "Rani Prameswari",
    amount: 54000,
    date: "2026-04-17T09:10:00+07:00",
    method: "Transfer",
    kind: "Full",
    status: "Paid",
    cashier: "Mira Amelia",
    remainingBalance: 0,
  },
  {
    id: "pay-3",
    orderId: "order-3",
    invoiceNo: "INV-240416-084",
    customerName: "Budi Santosa",
    amount: 96000,
    date: "2026-04-16T13:30:00+07:00",
    method: "Transfer",
    kind: "Full",
    status: "Paid",
    cashier: "Dewi Lestari",
    remainingBalance: 0,
  },
  {
    id: "pay-4",
    orderId: "order-5",
    invoiceNo: "INV-240415-066",
    customerName: "Nadira Azzahra",
    amount: 99000,
    date: "2026-04-15T15:45:00+07:00",
    method: "Cash",
    kind: "Full",
    status: "Paid",
    cashier: "Dewi Lestari",
    remainingBalance: 0,
  },
];

export const expenses: ExpenseRecord[] = [
  {
    id: "exp-1",
    category: "Listrik",
    amount: 850000,
    date: "2026-04-02T08:00:00+07:00",
    note: "Token listrik outlet utama",
    createdBy: "Dewi Lestari",
  },
  {
    id: "exp-2",
    category: "Air",
    amount: 420000,
    date: "2026-04-05T09:30:00+07:00",
    note: "Pembayaran PDAM bulanan",
    createdBy: "Dewi Lestari",
  },
  {
    id: "exp-3",
    category: "Sabun",
    amount: 315000,
    date: "2026-04-09T11:20:00+07:00",
    note: "Restock detergent premium",
    createdBy: "Mira Amelia",
  },
  {
    id: "exp-4",
    category: "Gaji",
    amount: 2800000,
    date: "2026-04-15T16:00:00+07:00",
    note: "Payroll staff paruh bulan",
    createdBy: "Dewi Lestari",
  },
  {
    id: "exp-5",
    category: "Maintenance",
    amount: 650000,
    date: "2026-04-16T13:00:00+07:00",
    note: "Servis mesin dryer",
    createdBy: "Dewi Lestari",
  },
];

export const attendanceRecords: AttendanceRecord[] = [
  {
    id: "att-1",
    userId: "user-4",
    employeeName: "Bagus Pradana",
    role: "Karyawan",
    date: "2026-04-17T00:00:00+07:00",
    clockIn: "2026-04-17T06:58:00+07:00",
    clockOut: "2026-04-17T15:55:00+07:00",
    photoLabel: "Foto apron biru depan outlet",
    status: "Completed",
    location: "Outlet BlueClean Cempaka",
  },
  {
    id: "att-2",
    userId: "user-5",
    employeeName: "Nisa Ramadhani",
    role: "Karyawan",
    date: "2026-04-17T00:00:00+07:00",
    clockIn: "2026-04-17T11:07:00+07:00",
    photoLabel: "Foto selfie area front desk",
    status: "Late",
    location: "Outlet BlueClean Cempaka",
  },
  {
    id: "att-3",
    userId: "user-2",
    employeeName: "Mira Amelia",
    role: "Kasir",
    date: "2026-04-17T00:00:00+07:00",
    clockIn: "2026-04-17T08:53:00+07:00",
    photoLabel: "Foto shift pagi dengan mesin POS",
    status: "On Time",
    location: "Outlet BlueClean Cempaka",
  },
  {
    id: "att-4",
    userId: "user-4",
    employeeName: "Bagus Pradana",
    role: "Karyawan",
    date: "2026-04-16T00:00:00+07:00",
    clockIn: "2026-04-16T06:59:00+07:00",
    clockOut: "2026-04-16T16:02:00+07:00",
    photoLabel: "Foto mesin washer belakang",
    status: "Completed",
    location: "Outlet BlueClean Cempaka",
  },
];

export const pageMeta: Record<string, { title: string; description: string }> = {
  "/dashboard": {
    title: "Dashboard Operasional",
    description: "Pantau order, cashflow, dan performa outlet laundry dalam satu layar.",
  },
  "/orders": {
    title: "Order Laundry",
    description: "Kelola transaksi masuk, status pengerjaan, dan invoice pelanggan.",
  },
  "/payments": {
    title: "Pembayaran",
    description: "Monitor pembayaran DP, pelunasan, dan transaksi yang masih outstanding.",
  },
  "/expenses": {
    title: "Expenses",
    description: "Catat dan pantau pengeluaran operasional harian maupun bulanan.",
  },
  "/reports/financial": {
    title: "Financial Report",
    description: "Lihat revenue, expense, dan laba bersih berdasarkan periode terpilih.",
  },
  "/reports/orders": {
    title: "Order Report",
    description: "Analisis volume order, layanan terlaris, dan SLA penyelesaian.",
  },
  "/master/customers": {
    title: "Master Customer",
    description: "Kelola daftar pelanggan beserta segmentasi dan kontak aktif mereka.",
  },
  "/master/products": {
    title: "Master Product",
    description: "Atur katalog layanan kiloan dan satuan untuk outlet laundry.",
  },
  "/master/users": {
    title: "Master User",
    description: "Atur akun, role, dan status pengguna internal BlueClean.",
  },
  "/attendance": {
    title: "Absensi Karyawan",
    description: "Visual clock in dan clock out dengan bukti foto serta status kehadiran.",
  },
  "/attendance/history": {
    title: "Riwayat Absensi",
    description: "Tinjau histori absensi harian untuk owner, admin, dan karyawan.",
  },
};

export function getPageMeta(pathname: string) {
  if (pathname.startsWith("/orders/")) {
    return {
      title: "Detail Order",
      description: "Timeline proses laundry, item order, dan status pembayaran pelanggan.",
    };
  }

  return (
    pageMeta[pathname] ?? {
      title: "BlueClean Laundry Admin",
      description: "Sistem manajemen laundry frontend-only dengan mock data realistis.",
    }
  );
}

export function getDashboardMetrics() {
  const activeOrders = orders.filter(
    (order) => order.status !== "PickedUp" && order.status !== "Canceled",
  ).length;
  const completedRevenue = orders
    .filter((order) => order.status === "Completed" || order.status === "PickedUp")
    .reduce((total, order) => total + order.totalAmount, 0);
  const totalExpense = expenses.reduce((total, item) => total + item.amount, 0);

  return {
    activeOrders,
    totalOrders: orders.length,
    completedRevenue,
    totalExpense,
    netProfit: completedRevenue - totalExpense,
    outstandingBalance: orders.reduce(
      (total, order) => total + (order.totalAmount - order.amountPaid),
      0,
    ),
  };
}

export function getOrderStatusCount() {
  return orderFlow.map((status) => ({
    status,
    total: orders.filter((order) => order.status === status).length,
  }));
}

export function getPaymentStatusCount() {
  return ["Unpaid", "Partial", "Paid"].map((status) => ({
    status: status as PaymentStatus,
    total: orders.filter((order) => order.paymentStatus === status).length,
  }));
}

export function getServicePerformance() {
  const accumulator = new Map<
    string,
    { service: string; orders: number; revenue: number }
  >();

  for (const order of orders) {
    for (const item of order.items) {
      const current = accumulator.get(item.name) ?? {
        service: item.name,
        orders: 0,
        revenue: 0,
      };
      current.orders += item.quantity;
      current.revenue += item.subtotal;
      accumulator.set(item.name, current);
    }
  }

  return Array.from(accumulator.values()).sort((left, right) => right.revenue - left.revenue);
}

export function getReportSummary(startDate?: string, endDate?: string) {
  const isInRange = (value: string) => {
    const date = new Date(value).getTime();
    const start = startDate ? new Date(startDate).getTime() : Number.NEGATIVE_INFINITY;
    const end = endDate ? new Date(endDate).getTime() : Number.POSITIVE_INFINITY;

    return date >= start && date <= end;
  };

  const filteredOrders = orders.filter((order) => isInRange(order.createdAt));
  const filteredExpenses = expenses.filter((expense) => isInRange(expense.date));
  const revenue = filteredOrders
    .filter((order) => order.status === "Completed" || order.status === "PickedUp")
    .reduce((total, order) => total + order.totalAmount, 0);
  const expenseTotal = filteredExpenses.reduce((total, expense) => total + expense.amount, 0);

  return {
    orders: filteredOrders,
    expenses: filteredExpenses,
    revenue,
    expenseTotal,
    profit: revenue - expenseTotal,
  };
}
