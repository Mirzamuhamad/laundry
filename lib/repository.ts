import "server-only";

import type { Prisma } from "@prisma/client";
import { prisma, hasDatabaseUrl } from "@/lib/prisma";
import {
  addSqlOrderPayment,
  createSqlAttendance,
  createSqlCustomer,
  createSqlExpense,
  createSqlOrder,
  createSqlPayment,
  createSqlProduct,
  createSqlUser,
  getSqlBootstrapData,
  updateSqlAttendanceClockOut,
  updateSqlCustomer,
  updateSqlOrderStatus,
  updateSqlProduct,
  updateSqlUser,
} from "@/lib/sqlserver-repository";
import {
  attendanceRecords,
  customers,
  expenses,
  getDashboardMetrics,
  getOrderStatusCount,
  getPaymentStatusCount,
  getReportSummary,
  orders,
  payments,
  products,
  serviceOptions,
  users,
  type AppUser,
  type AttendanceRecord,
  type Customer,
  type ExpenseRecord,
  type LaundryOrder,
  type OrderItem,
  type OrderStatus,
  type PaymentRecord,
  type PaymentStatus,
  type Product,
  type ServiceOption,
  type UserRole,
} from "@/lib/data";

export type BootstrapData = {
  source: "database" | "mock";
  customers: Customer[];
  products: Product[];
  serviceOptions: ServiceOption[];
  users: AppUser[];
  orders: LaundryOrder[];
  payments: PaymentRecord[];
  expenses: ExpenseRecord[];
  attendanceRecords: AttendanceRecord[];
};

export type CreateOrderInput = {
  invoiceNo?: string;
  customerId?: string;
  customerName: string;
  dueDate: string;
  cashier: string;
  paymentStatus: PaymentStatus;
  notes: string;
  amountPaid: number;
  totalAmount: number;
  totalWeight: number;
  items: Array<OrderItem & {
    serviceId?: string;
    serviceLabel?: string;
    serviceMultiplier?: number;
  }>;
};

export type CreateExpenseInput = Omit<ExpenseRecord, "id">;
export type CreatePaymentInput = Omit<PaymentRecord, "id">;
export type CreateCustomerInput = Omit<Customer, "id">;
export type CreateProductInput = Omit<Product, "id">;
export type CreateUserInput = Omit<AppUser, "id">;
export type UpdateCustomerInput = Omit<Customer, "id">;
export type UpdateProductInput = Omit<Product, "id">;
export type UpdateUserInput = Omit<AppUser, "id">;
export type OrderPaymentInput = {
  amount: number;
  method: PaymentRecord["method"];
  kind: PaymentRecord["kind"];
  cashier: string;
  date: string;
};

function isDatabaseReady() {
  return hasDatabaseUrl;
}

function toIso(value: Date | string) {
  return value instanceof Date ? value.toISOString() : value;
}

type DbOrder = Prisma.LaundryOrderGetPayload<{ include: { items: true } }>;

function toAttendanceStatus(status: string) {
  return status === "OnTime" ? "On Time" : status;
}

function fromAttendanceStatus(status: AttendanceRecord["status"]) {
  return status === "On Time" ? "OnTime" : status;
}

async function tryDatabase<T>(callback: () => Promise<T>, fallback: T): Promise<T> {
  if (!isDatabaseReady()) {
    return fallback;
  }

  try {
    return await callback();
  } catch (error) {
    console.warn("BlueClean database fallback:", error);
    return fallback;
  }
}

function mapOrderItem(item: {
  productId: string | null;
  name: string;
  quantity: number;
  price: number;
  subtotal: number;
  unitLabel: string;
}): OrderItem {
  return {
    productId: item.productId ?? "",
    name: item.name,
    quantity: item.quantity,
    price: item.price,
    subtotal: item.subtotal,
    unitLabel: item.unitLabel,
  };
}

function mapOrder(order: DbOrder): LaundryOrder {
  return {
    id: order.id,
    invoiceNo: order.invoiceNo,
    customerId: order.customerId ?? "",
    customerName: order.customerName,
    createdAt: toIso(order.createdAt),
    dueDate: toIso(order.dueDate),
    cashier: order.cashier,
    status: order.status as OrderStatus,
    paymentStatus: order.paymentStatus as PaymentStatus,
    notes: order.notes,
    amountPaid: order.amountPaid,
    totalAmount: order.totalAmount,
    totalWeight: order.totalWeight,
    items: order.items.map(mapOrderItem),
  };
}

export async function getBootstrapData(): Promise<BootstrapData> {
  const fallback: BootstrapData = {
    source: "mock",
    customers,
    products,
    serviceOptions,
    users,
    orders,
    payments,
    expenses,
    attendanceRecords,
  };

  try {
    const sqlData = await getSqlBootstrapData();
    if (sqlData) {
      return sqlData;
    }
  } catch (error) {
    console.warn("BlueClean SQL Server fallback:", error);
  }

  return tryDatabase<BootstrapData>(async () => {
    const [
      dbCustomers,
      dbProducts,
      dbServiceOptions,
      dbUsers,
      dbOrders,
      dbPayments,
      dbExpenses,
      dbAttendance,
    ] = await Promise.all([
      prisma.customer.findMany({ orderBy: { name: "asc" } }),
      prisma.product.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
      prisma.serviceOption.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
      prisma.appUser.findMany({ orderBy: { name: "asc" } }),
      prisma.laundryOrder.findMany({
        include: { items: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.paymentRecord.findMany({ orderBy: { date: "desc" } }),
      prisma.expenseRecord.findMany({ orderBy: { date: "desc" } }),
      prisma.attendanceRecord.findMany({ orderBy: { clockIn: "desc" } }),
    ]);

    return {
      source: "database",
      customers: dbCustomers.map((item) => ({
        id: item.id,
        name: item.name,
        phone: item.phone,
        address: item.address,
        tag: item.tag,
      })),
      products: dbProducts.map((item) => ({
        id: item.id,
        name: item.name,
        type: item.type as Product["type"],
        price: item.price,
        unitLabel: item.unitLabel,
        imageUrl: item.imageUrl ?? undefined,
        turnaround: item.turnaround,
      })),
      serviceOptions: dbServiceOptions.map((item) => ({
        id: item.id as ServiceOption["id"],
        label: item.label,
        turnaround: item.turnaround,
        multiplier: item.multiplier,
        accent: item.accent,
      })),
      users: dbUsers.map((item) => ({
        id: item.id,
        username: item.username,
        name: item.name,
        role: item.role as AppUser["role"],
        shift: item.shift,
        status: item.status as AppUser["status"],
      })),
      orders: dbOrders.map(mapOrder),
      payments: dbPayments.map((item) => ({
        id: item.id,
        orderId: item.orderId ?? "",
        invoiceNo: item.invoiceNo,
        customerName: item.customerName,
        amount: item.amount,
        date: toIso(item.date),
        method: item.method as PaymentRecord["method"],
        kind: item.kind as PaymentRecord["kind"],
        status: item.status as PaymentStatus,
        cashier: item.cashier,
        remainingBalance: item.remainingBalance,
      })),
      expenses: dbExpenses.map((item) => ({
        id: item.id,
        category: item.category as ExpenseRecord["category"],
        amount: item.amount,
        date: toIso(item.date),
        note: item.note,
        createdBy: item.createdBy,
      })),
      attendanceRecords: dbAttendance.map((item) => ({
        id: item.id,
        userId: item.userId ?? "",
        employeeName: item.employeeName,
        role: item.role as UserRole,
        date: toIso(item.date),
        clockIn: toIso(item.clockIn),
        clockOut: item.clockOut ? toIso(item.clockOut) : undefined,
        photoLabel: item.photoLabel,
        status: toAttendanceStatus(item.status) as AttendanceRecord["status"],
        location: item.location,
      })),
    };
  }, fallback);
}

export async function getDashboardData() {
  const data = await getBootstrapData();

  if (data.source === "mock") {
    return {
      source: data.source,
      metrics: getDashboardMetrics(),
      orderBreakdown: getOrderStatusCount(),
      paymentBreakdown: getPaymentStatusCount(),
      recentOrders: orders.slice(0, 3),
      recentPayments: payments.slice(0, 3),
    };
  }

  const activeOrders = data.orders.filter(
    (order) => order.status !== "PickedUp" && order.status !== "Canceled",
  ).length;
  const completedRevenue = data.orders
    .filter((order) => order.status === "Completed" || order.status === "PickedUp")
    .reduce((total, order) => total + order.totalAmount, 0);
  const totalExpense = data.expenses.reduce((total, item) => total + item.amount, 0);

  return {
    source: data.source,
    metrics: {
      activeOrders,
      totalOrders: data.orders.length,
      completedRevenue,
      totalExpense,
      netProfit: completedRevenue - totalExpense,
      outstandingBalance: data.orders.reduce(
        (total, order) => total + (order.totalAmount - order.amountPaid),
        0,
      ),
    },
    orderBreakdown: (["Received", "Washing", "Ironing", "Completed", "PickedUp", "Canceled"] as const).map(
      (status) => ({
        status,
        total: data.orders.filter((order) => order.status === status).length,
      }),
    ),
    paymentBreakdown: (["Unpaid", "Partial", "Paid"] as const).map((status) => ({
      status,
      total: data.orders.filter((order) => order.paymentStatus === status).length,
    })),
    recentOrders: data.orders.slice(0, 3),
    recentPayments: data.payments.slice(0, 3),
  };
}

export async function getReportData(startDate?: string, endDate?: string) {
  const data = await getBootstrapData();

  if (data.source === "mock") {
    return { source: data.source, ...getReportSummary(startDate, endDate) };
  }

  const isInRange = (value: string) => {
    const date = new Date(value).getTime();
    const start = startDate ? new Date(startDate).getTime() : Number.NEGATIVE_INFINITY;
    const end = endDate ? new Date(endDate).getTime() : Number.POSITIVE_INFINITY;

    return date >= start && date <= end;
  };
  const filteredOrders = data.orders.filter((order) => isInRange(order.createdAt));
  const filteredExpenses = data.expenses.filter((expense) => isInRange(expense.date));
  const revenue = filteredOrders
    .filter((order) => order.status === "Completed" || order.status === "PickedUp")
    .reduce((total, order) => total + order.totalAmount, 0);
  const expenseTotal = filteredExpenses.reduce((total, expense) => total + expense.amount, 0);

  return {
    source: data.source,
    orders: filteredOrders,
    expenses: filteredExpenses,
    revenue,
    expenseTotal,
    profit: revenue - expenseTotal,
  };
}

export async function createOrder(input: CreateOrderInput) {
  const fallbackOrder: LaundryOrder = {
    id: `order-local-${Date.now()}`,
    invoiceNo: input.invoiceNo ?? `INV-${Date.now()}`,
    customerId: input.customerId ?? "",
    customerName: input.customerName,
    createdAt: new Date().toISOString(),
    dueDate: input.dueDate,
    cashier: input.cashier,
    status: "Received",
    paymentStatus: input.paymentStatus,
    notes: input.notes,
    amountPaid: input.amountPaid,
    totalAmount: input.totalAmount,
    totalWeight: input.totalWeight,
    items: input.items,
  };

  try {
    const sqlOrder = await createSqlOrder(input);
    if (sqlOrder) {
      return sqlOrder;
    }
  } catch (error) {
    console.warn("BlueClean SQL Server create order fallback:", error);
  }

  return tryDatabase<LaundryOrder>(async () => {
    const invoiceNo =
      input.invoiceNo ??
      `INV-${new Date().toISOString().slice(2, 10).replaceAll("-", "")}-${Math.floor(Math.random() * 900 + 100)}`;

    const order = await prisma.laundryOrder.create({
      data: {
        invoiceNo,
        customerId: input.customerId || null,
        customerName: input.customerName,
        dueDate: new Date(input.dueDate),
        cashier: input.cashier,
        paymentStatus: input.paymentStatus,
        notes: input.notes,
        amountPaid: input.amountPaid,
        totalAmount: input.totalAmount,
        totalWeight: input.totalWeight,
        items: {
          create: input.items.map((item) => ({
            productId: item.productId || null,
            name: item.name,
            quantity: item.quantity,
            price: item.price,
            subtotal: item.subtotal,
            unitLabel: item.unitLabel,
            serviceId: item.serviceId,
            serviceLabel: item.serviceLabel,
            serviceMultiplier: item.serviceMultiplier,
          })),
        },
      },
      include: { items: true },
    });

    if (input.amountPaid > 0) {
      await prisma.paymentRecord.create({
        data: {
          orderId: order.id,
          invoiceNo: order.invoiceNo,
          customerName: order.customerName,
          amount: input.amountPaid,
          method: "Cash",
          kind: input.amountPaid >= input.totalAmount ? "Full" : "DP",
          status: input.paymentStatus,
          cashier: input.cashier,
          remainingBalance: Math.max(input.totalAmount - input.amountPaid, 0),
        },
      });
    }

    return mapOrder(order);
  }, fallbackOrder);
}

export async function createExpense(input: CreateExpenseInput) {
  const fallback: ExpenseRecord = {
    id: `exp-local-${Date.now()}`,
    ...input,
  };

  try {
    const sqlExpense = await createSqlExpense(input);
    if (sqlExpense) {
      return sqlExpense;
    }
  } catch (error) {
    console.warn("BlueClean SQL Server create expense fallback:", error);
  }

  return tryDatabase<ExpenseRecord>(async () => {
    const expense = await prisma.expenseRecord.create({
      data: {
        category: input.category,
        amount: input.amount,
        date: new Date(input.date),
        note: input.note,
        createdBy: input.createdBy,
      },
    });

    return {
      id: expense.id,
      category: expense.category as ExpenseRecord["category"],
      amount: expense.amount,
      date: toIso(expense.date),
      note: expense.note,
      createdBy: expense.createdBy,
    };
  }, fallback);
}

export async function createPayment(input: CreatePaymentInput) {
  const fallback: PaymentRecord = { id: `pay-local-${Date.now()}`, ...input };

  try {
    const sqlPayment = await createSqlPayment(input);
    if (sqlPayment) {
      return sqlPayment;
    }
  } catch (error) {
    console.warn("BlueClean SQL Server create payment fallback:", error);
  }

  return tryDatabase<PaymentRecord>(async () => {
    const payment = await prisma.paymentRecord.create({
      data: {
        orderId: input.orderId || null,
        invoiceNo: input.invoiceNo,
        customerName: input.customerName,
        amount: input.amount,
        date: new Date(input.date),
        method: input.method,
        kind: input.kind,
        status: input.status,
        cashier: input.cashier,
        remainingBalance: input.remainingBalance,
      },
    });

    return {
      id: payment.id,
      orderId: payment.orderId ?? "",
      invoiceNo: payment.invoiceNo,
      customerName: payment.customerName,
      amount: payment.amount,
      date: toIso(payment.date),
      method: payment.method as PaymentRecord["method"],
      kind: payment.kind as PaymentRecord["kind"],
      status: payment.status as PaymentStatus,
      cashier: payment.cashier,
      remainingBalance: payment.remainingBalance,
    };
  }, fallback);
}

export async function updateOrderStatus(id: string, status: OrderStatus) {
  const fallback = orders.find((order) => order.id === id || order.invoiceNo === id);

  try {
    const sqlOrder = await updateSqlOrderStatus(id, status);
    if (sqlOrder) {
      return sqlOrder;
    }
  } catch (error) {
    console.warn("BlueClean SQL Server update order status fallback:", error);
  }

  return tryDatabase<LaundryOrder | null>(async () => {
    const order = await prisma.laundryOrder.update({
      where: { id },
      data: { status },
      include: { items: true },
    });

    return mapOrder(order);
  }, fallback ? { ...fallback, status } : null);
}

export async function addOrderPayment(id: string, input: OrderPaymentInput) {
  const fallbackOrder = orders.find((order) => order.id === id || order.invoiceNo === id);

  try {
    const sqlPayment = await addSqlOrderPayment(id, input);
    if (sqlPayment) {
      return sqlPayment;
    }
  } catch (error) {
    console.warn("BlueClean SQL Server add order payment fallback:", error);
  }

  if (!fallbackOrder) {
    return null;
  }

  const nextAmountPaid = Math.min(fallbackOrder.totalAmount, fallbackOrder.amountPaid + input.amount);
  const nextStatus: PaymentStatus =
    nextAmountPaid >= fallbackOrder.totalAmount ? "Paid" : nextAmountPaid > 0 ? "Partial" : "Unpaid";
  const remainingBalance = Math.max(fallbackOrder.totalAmount - nextAmountPaid, 0);
  const payment: PaymentRecord = {
    id: `pay-local-${Date.now()}`,
    orderId: fallbackOrder.id,
    invoiceNo: fallbackOrder.invoiceNo,
    customerName: fallbackOrder.customerName,
    amount: input.amount,
    date: input.date,
    method: input.method,
    kind: input.kind,
    status: nextStatus,
    cashier: input.cashier,
    remainingBalance,
  };

  return {
    order: {
      ...fallbackOrder,
      amountPaid: nextAmountPaid,
      paymentStatus: nextStatus,
    },
    payment,
  };
}

export async function createCustomer(input: CreateCustomerInput) {
  const fallback: Customer = { id: `cust-local-${Date.now()}`, ...input };

  try {
    const sqlCustomer = await createSqlCustomer(input);
    if (sqlCustomer) {
      return sqlCustomer;
    }
  } catch (error) {
    console.warn("BlueClean SQL Server create customer fallback:", error);
  }

  return tryDatabase<Customer>(async () => {
    const customer = await prisma.customer.create({ data: input });

    return {
      id: customer.id,
      name: customer.name,
      phone: customer.phone,
      address: customer.address,
      tag: customer.tag,
    };
  }, fallback);
}

export async function updateCustomer(id: string, input: UpdateCustomerInput) {
  const fallback: Customer = { id, ...input };

  try {
    const sqlCustomer = await updateSqlCustomer(id, input);
    if (sqlCustomer) {
      return sqlCustomer;
    }
  } catch (error) {
    console.warn("BlueClean SQL Server update customer fallback:", error);
  }

  return fallback;
}

export async function createProduct(input: CreateProductInput) {
  const fallback: Product = { id: `prod-local-${Date.now()}`, ...input };

  try {
    const sqlProduct = await createSqlProduct(input);
    if (sqlProduct) {
      return sqlProduct;
    }
  } catch (error) {
    console.warn("BlueClean SQL Server create product fallback:", error);
  }

  return tryDatabase<Product>(async () => {
    const product = await prisma.product.create({ data: input });

    return {
      id: product.id,
      name: product.name,
      type: product.type as Product["type"],
      price: product.price,
      unitLabel: product.unitLabel,
      imageUrl: product.imageUrl ?? undefined,
      turnaround: product.turnaround,
    };
  }, fallback);
}

export async function updateProduct(id: string, input: UpdateProductInput) {
  const fallback: Product = { id, ...input };

  try {
    const sqlProduct = await updateSqlProduct(id, input);
    if (sqlProduct) {
      return sqlProduct;
    }
  } catch (error) {
    console.warn("BlueClean SQL Server update product fallback:", error);
  }

  return fallback;
}

export async function createUser(input: CreateUserInput) {
  const fallback: AppUser = { id: `user-local-${Date.now()}`, ...input };

  try {
    const sqlUser = await createSqlUser(input);
    if (sqlUser) {
      return sqlUser;
    }
  } catch (error) {
    console.warn("BlueClean SQL Server create user fallback:", error);
  }

  return tryDatabase<AppUser>(async () => {
    const user = await prisma.appUser.create({ data: input });

    return {
      id: user.id,
      username: user.username,
      name: user.name,
      role: user.role as AppUser["role"],
      shift: user.shift,
      status: user.status as AppUser["status"],
    };
  }, fallback);
}

export async function updateUser(id: string, input: UpdateUserInput) {
  const fallback: AppUser = { id, ...input };

  try {
    const sqlUser = await updateSqlUser(id, input);
    if (sqlUser) {
      return sqlUser;
    }
  } catch (error) {
    console.warn("BlueClean SQL Server update user fallback:", error);
  }

  return fallback;
}

export async function createAttendance(input: Omit<AttendanceRecord, "id">) {
  const fallback: AttendanceRecord = {
    id: `att-local-${Date.now()}`,
    ...input,
  };

  try {
    const sqlAttendance = await createSqlAttendance(input);
    if (sqlAttendance) {
      return sqlAttendance;
    }
  } catch (error) {
    console.warn("BlueClean SQL Server create attendance fallback:", error);
  }

  return tryDatabase<AttendanceRecord>(async () => {
    const attendance = await prisma.attendanceRecord.create({
      data: {
        userId: input.userId || null,
        employeeName: input.employeeName,
        role: input.role,
        date: new Date(input.date),
        clockIn: new Date(input.clockIn),
        clockOut: input.clockOut ? new Date(input.clockOut) : null,
        photoLabel: input.photoLabel,
        status: fromAttendanceStatus(input.status),
        location: input.location,
      },
    });

    return {
      id: attendance.id,
      userId: attendance.userId ?? "",
      employeeName: attendance.employeeName,
        role: attendance.role as UserRole,
      date: toIso(attendance.date),
      clockIn: toIso(attendance.clockIn),
      clockOut: attendance.clockOut ? toIso(attendance.clockOut) : undefined,
      photoLabel: attendance.photoLabel,
      status: toAttendanceStatus(attendance.status) as AttendanceRecord["status"],
      location: attendance.location,
    };
  }, fallback);
}

export async function updateAttendanceClockOut(id: string, clockOut: string, photoLabel: string) {
  const fallback: AttendanceRecord = {
    id,
    userId: "",
    employeeName: "Bagus Pradana",
    role: "Karyawan",
    date: new Date().toISOString(),
    clockIn: new Date().toISOString(),
    clockOut,
    photoLabel,
    status: "Completed",
    location: "Outlet BlueClean Cempaka",
  };

  try {
    const sqlAttendance = await updateSqlAttendanceClockOut(id, clockOut, photoLabel);
    if (sqlAttendance) {
      return sqlAttendance;
    }
  } catch (error) {
    console.warn("BlueClean SQL Server clock out fallback:", error);
  }

  return fallback;
}
