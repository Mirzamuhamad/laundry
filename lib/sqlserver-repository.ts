import "server-only";

import { randomUUID } from "crypto";
import sql from "mssql";
import { getSqlPool, hasSqlServerConnectionString, querySql } from "@/lib/sqlserver";
import {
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
import type {
  BootstrapData,
  CreateCustomerInput,
  CreateExpenseInput,
  CreateOrderInput,
  CreatePaymentInput,
  CreateProductInput,
  CreateUserInput,
  OrderPaymentInput,
  UpdateCustomerInput,
  UpdateProductInput,
  UpdateUserInput,
} from "@/lib/repository";

type DbOrder = Omit<LaundryOrder, "items">;
type DbOrderItem = OrderItem & { orderId: string };

function iso(value: Date | string | null | undefined) {
  return value instanceof Date ? value.toISOString() : (value ?? undefined);
}

function attendanceStatus(status: string) {
  return status === "OnTime" ? "On Time" : status;
}

function dbAttendanceStatus(status: AttendanceRecord["status"]) {
  return status === "On Time" ? "OnTime" : status;
}

export async function getSqlBootstrapData(): Promise<BootstrapData | null> {
  if (!hasSqlServerConnectionString) {
    return null;
  }

  const [
    dbCustomers,
    dbProducts,
    dbServiceOptions,
    dbUsers,
    dbOrders,
    dbOrderItems,
    dbPayments,
    dbExpenses,
    dbAttendance,
  ] = await Promise.all([
    querySql<Customer>("SELECT id, name, phone, address, tag FROM [Customer] ORDER BY name"),
    querySql<Product>("SELECT id, name, type, price, unitLabel, imageUrl, turnaround FROM [Product] WHERE isActive = 1 ORDER BY name"),
    querySql<ServiceOption>("SELECT id, label, turnaround, multiplier, accent FROM [ServiceOption] WHERE isActive = 1 ORDER BY sortOrder"),
    querySql<AppUser>("SELECT id, username, name, role, shift, status FROM [AppUser] ORDER BY name"),
    querySql<DbOrder>(
      "SELECT id, invoiceNo, customerId, customerName, createdAt, dueDate, cashier, status, paymentStatus, notes, amountPaid, totalAmount, totalWeight FROM [LaundryOrder] ORDER BY createdAt DESC",
    ),
    querySql<DbOrderItem>(
      "SELECT orderId, productId, name, quantity, price, subtotal, unitLabel FROM [OrderItem] ORDER BY id",
    ),
    querySql<PaymentRecord>(
      "SELECT id, ISNULL(orderId, '') AS orderId, invoiceNo, customerName, amount, date, method, kind, status, cashier, remainingBalance FROM [PaymentRecord] ORDER BY date DESC",
    ),
    querySql<ExpenseRecord>(
      "SELECT id, category, amount, date, note, createdBy FROM [ExpenseRecord] ORDER BY date DESC",
    ),
    querySql<AttendanceRecord>(
      "SELECT id, ISNULL(userId, '') AS userId, employeeName, role, date, clockIn, clockOut, photoLabel, status, location FROM [AttendanceRecord] ORDER BY clockIn DESC",
    ),
  ]);

  const itemsByOrder = new Map<string, OrderItem[]>();
  for (const item of dbOrderItems) {
    const list = itemsByOrder.get(item.orderId) ?? [];
    list.push({
      productId: item.productId,
      name: item.name,
      quantity: item.quantity,
      price: item.price,
      subtotal: item.subtotal,
      unitLabel: item.unitLabel,
    });
    itemsByOrder.set(item.orderId, list);
  }

  return {
    source: "database",
    customers: dbCustomers,
    products: dbProducts.map((item) => ({ ...item, type: item.type as Product["type"] })),
    serviceOptions: dbServiceOptions.map((item) => ({ ...item, id: item.id as ServiceOption["id"] })),
    users: dbUsers.map((item) => ({
      ...item,
      role: item.role as AppUser["role"],
      status: item.status as AppUser["status"],
    })),
    orders: dbOrders.map((order) => ({
      ...order,
      customerId: order.customerId ?? "",
      createdAt: iso(order.createdAt) as string,
      dueDate: iso(order.dueDate) as string,
      status: order.status as OrderStatus,
      paymentStatus: order.paymentStatus as PaymentStatus,
      items: itemsByOrder.get(order.id) ?? [],
    })),
    payments: dbPayments.map((item) => ({
      ...item,
      date: iso(item.date) as string,
      method: item.method as PaymentRecord["method"],
      kind: item.kind as PaymentRecord["kind"],
      status: item.status as PaymentStatus,
    })),
    expenses: dbExpenses.map((item) => ({
      ...item,
      date: iso(item.date) as string,
      category: item.category as ExpenseRecord["category"],
    })),
    attendanceRecords: dbAttendance.map((item) => ({
      ...item,
      role: item.role as UserRole,
      date: iso(item.date) as string,
      clockIn: iso(item.clockIn) as string,
      clockOut: iso(item.clockOut),
      status: attendanceStatus(item.status) as AttendanceRecord["status"],
    })),
  };
}

export async function createSqlOrder(input: CreateOrderInput): Promise<LaundryOrder | null> {
  if (!hasSqlServerConnectionString) {
    return null;
  }

  const pool = await getSqlPool();
  const transaction = new sql.Transaction(pool);
  await transaction.begin();

  try {
    const id = randomUUID();
    const invoiceNo = input.invoiceNo ?? `INV-${Date.now()}`;
    const createdAt = new Date();

    await new sql.Request(transaction)
      .input("id", id)
      .input("invoiceNo", invoiceNo)
      .input("customerId", input.customerId || null)
      .input("customerName", input.customerName)
      .input("createdAt", createdAt)
      .input("dueDate", new Date(input.dueDate))
      .input("cashier", input.cashier)
      .input("paymentStatus", input.paymentStatus)
      .input("notes", input.notes)
      .input("amountPaid", input.amountPaid)
      .input("totalAmount", input.totalAmount)
      .input("totalWeight", input.totalWeight)
      .query(`
        INSERT INTO [LaundryOrder]
          (id, invoiceNo, customerId, customerName, createdAt, dueDate, cashier, status, paymentStatus, notes, amountPaid, totalAmount, totalWeight, updatedAt)
        VALUES
          (@id, @invoiceNo, @customerId, @customerName, @createdAt, @dueDate, @cashier, 'Received', @paymentStatus, @notes, @amountPaid, @totalAmount, @totalWeight, @createdAt)
      `);

    for (const item of input.items) {
      await new sql.Request(transaction)
        .input("id", randomUUID())
        .input("orderId", id)
        .input("productId", item.productId || null)
        .input("name", item.name)
        .input("quantity", item.quantity)
        .input("price", item.price)
        .input("subtotal", item.subtotal)
        .input("unitLabel", item.unitLabel)
        .input("serviceId", item.serviceId ?? null)
        .input("serviceLabel", item.serviceLabel ?? null)
        .input("serviceMultiplier", item.serviceMultiplier ?? null)
        .query(`
          INSERT INTO [OrderItem]
            (id, orderId, productId, name, quantity, price, subtotal, unitLabel, serviceId, serviceLabel, serviceMultiplier)
          VALUES
            (@id, @orderId, @productId, @name, @quantity, @price, @subtotal, @unitLabel, @serviceId, @serviceLabel, @serviceMultiplier)
        `);
    }

    await transaction.commit();

    return {
      id,
      invoiceNo,
      customerId: input.customerId ?? "",
      customerName: input.customerName,
      createdAt: createdAt.toISOString(),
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
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

export async function createSqlExpense(input: CreateExpenseInput): Promise<ExpenseRecord | null> {
  if (!hasSqlServerConnectionString) return null;
  const id = randomUUID();
  const date = new Date(input.date);
  await querySql(
    "INSERT INTO [ExpenseRecord] (id, category, amount, date, note, createdBy, createdAt, updatedAt) VALUES (@id, @category, @amount, @date, @note, @createdBy, GETDATE(), GETDATE())",
    { id, category: input.category, amount: input.amount, date, note: input.note, createdBy: input.createdBy },
  );
  return { id, ...input, date: date.toISOString() };
}

export async function createSqlPayment(input: CreatePaymentInput): Promise<PaymentRecord | null> {
  if (!hasSqlServerConnectionString) return null;
  const id = randomUUID();
  const date = new Date(input.date);
  await querySql(
    "INSERT INTO [PaymentRecord] (id, orderId, invoiceNo, customerName, amount, date, method, kind, status, cashier, remainingBalance, createdAt, updatedAt) VALUES (@id, @orderId, @invoiceNo, @customerName, @amount, @date, @method, @kind, @status, @cashier, @remainingBalance, GETDATE(), GETDATE())",
    { id, ...input, orderId: input.orderId || null, date },
  );
  return { id, ...input, date: date.toISOString() };
}

export async function createSqlCustomer(input: CreateCustomerInput): Promise<Customer | null> {
  if (!hasSqlServerConnectionString) return null;
  const id = randomUUID();
  await querySql(
    "INSERT INTO [Customer] (id, name, phone, address, tag, createdAt, updatedAt) VALUES (@id, @name, @phone, @address, @tag, GETDATE(), GETDATE())",
    { id, ...input },
  );
  return { id, ...input };
}

export async function createSqlProduct(input: CreateProductInput): Promise<Product | null> {
  if (!hasSqlServerConnectionString) return null;
  const id = randomUUID();
  await querySql(
    "INSERT INTO [Product] (id, name, type, price, unitLabel, imageUrl, turnaround, isActive, createdAt, updatedAt) VALUES (@id, @name, @type, @price, @unitLabel, @imageUrl, @turnaround, 1, GETDATE(), GETDATE())",
    { id, ...input, imageUrl: input.imageUrl ?? null },
  );
  return { id, ...input };
}

export async function createSqlUser(input: CreateUserInput): Promise<AppUser | null> {
  if (!hasSqlServerConnectionString) return null;
  const id = randomUUID();
  await querySql(
    "INSERT INTO [AppUser] (id, username, name, role, shift, status, createdAt, updatedAt) VALUES (@id, @username, @name, @role, @shift, @status, GETDATE(), GETDATE())",
    { id, ...input },
  );
  return { id, ...input };
}

export async function updateSqlCustomer(id: string, input: UpdateCustomerInput): Promise<Customer | null> {
  if (!hasSqlServerConnectionString) return null;

  await querySql(
    "UPDATE [Customer] SET name = @name, phone = @phone, address = @address, tag = @tag, updatedAt = GETDATE() WHERE id = @id",
    { id, ...input },
  );

  const [customer] = await querySql<Customer>(
    "SELECT id, name, phone, address, tag FROM [Customer] WHERE id = @id",
    { id },
  );
  return customer ?? null;
}

export async function updateSqlProduct(id: string, input: UpdateProductInput): Promise<Product | null> {
  if (!hasSqlServerConnectionString) return null;

  await querySql(
    "UPDATE [Product] SET name = @name, type = @type, price = @price, unitLabel = @unitLabel, imageUrl = @imageUrl, turnaround = @turnaround, updatedAt = GETDATE() WHERE id = @id",
    { id, ...input, imageUrl: input.imageUrl ?? null },
  );

  const [product] = await querySql<Product>(
    "SELECT id, name, type, price, unitLabel, imageUrl, turnaround FROM [Product] WHERE id = @id",
    { id },
  );
  return product ? { ...product, type: product.type as Product["type"] } : null;
}

export async function updateSqlUser(id: string, input: UpdateUserInput): Promise<AppUser | null> {
  if (!hasSqlServerConnectionString) return null;

  await querySql(
    "UPDATE [AppUser] SET username = @username, name = @name, role = @role, shift = @shift, status = @status, updatedAt = GETDATE() WHERE id = @id",
    { id, ...input },
  );

  const [user] = await querySql<AppUser>(
    "SELECT id, username, name, role, shift, status FROM [AppUser] WHERE id = @id",
    { id },
  );
  return user
    ? {
        ...user,
        role: user.role as AppUser["role"],
        status: user.status as AppUser["status"],
      }
    : null;
}

export async function createSqlAttendance(input: Omit<AttendanceRecord, "id">): Promise<AttendanceRecord | null> {
  if (!hasSqlServerConnectionString) return null;
  const id = randomUUID();
  await querySql(
    "INSERT INTO [AttendanceRecord] (id, userId, employeeName, role, date, clockIn, clockOut, photoLabel, status, location, createdAt, updatedAt) VALUES (@id, @userId, @employeeName, @role, @date, @clockIn, @clockOut, @photoLabel, @status, @location, GETDATE(), GETDATE())",
    {
      id,
      userId: input.userId || null,
      employeeName: input.employeeName,
      role: input.role,
      date: new Date(input.date),
      clockIn: new Date(input.clockIn),
      clockOut: input.clockOut ? new Date(input.clockOut) : null,
      photoLabel: input.photoLabel,
      status: dbAttendanceStatus(input.status),
      location: input.location,
    },
  );
  return { id, ...input };
}

export async function updateSqlAttendanceClockOut(
  id: string,
  clockOut: string,
  photoLabel: string,
): Promise<AttendanceRecord | null> {
  if (!hasSqlServerConnectionString) return null;

  await querySql(
    "UPDATE [AttendanceRecord] SET clockOut = @clockOut, photoLabel = @photoLabel, status = 'Completed', updatedAt = GETDATE() WHERE id = @id",
    { id, clockOut: new Date(clockOut), photoLabel },
  );

  const [record] = await querySql<AttendanceRecord>(
    "SELECT id, ISNULL(userId, '') AS userId, employeeName, role, date, clockIn, clockOut, photoLabel, status, location FROM [AttendanceRecord] WHERE id = @id",
    { id },
  );

  if (!record) {
    return null;
  }

  return {
    ...record,
    role: record.role as UserRole,
    date: iso(record.date) as string,
    clockIn: iso(record.clockIn) as string,
    clockOut: iso(record.clockOut),
    status: attendanceStatus(record.status) as AttendanceRecord["status"],
  };
}

export async function updateSqlOrderStatus(
  id: string,
  status: OrderStatus,
): Promise<LaundryOrder | null> {
  if (!hasSqlServerConnectionString) return null;

  await querySql(
    "UPDATE [LaundryOrder] SET status = @status, updatedAt = GETDATE() WHERE id = @id OR invoiceNo = @id",
    { id, status },
  );

  const data = await getSqlBootstrapData();
  return data?.orders.find((order) => order.id === id || order.invoiceNo === id) ?? null;
}

export async function addSqlOrderPayment(
  id: string,
  input: OrderPaymentInput,
): Promise<{ order: LaundryOrder; payment: PaymentRecord } | null> {
  if (!hasSqlServerConnectionString) return null;

  const pool = await getSqlPool();
  const transaction = new sql.Transaction(pool);
  await transaction.begin();

  try {
    const orderResult = await new sql.Request(transaction)
      .input("id", id)
      .query<Pick<LaundryOrder, "id" | "invoiceNo" | "customerName" | "amountPaid" | "totalAmount">>(
        "SELECT TOP 1 id, invoiceNo, customerName, amountPaid, totalAmount FROM [LaundryOrder] WHERE id = @id OR invoiceNo = @id",
      );
    const order = orderResult.recordset[0];

    if (!order) {
      throw new Error("Order not found");
    }

    const nextAmountPaid = Math.min(order.totalAmount, order.amountPaid + input.amount);
    const nextStatus: PaymentStatus =
      nextAmountPaid >= order.totalAmount ? "Paid" : nextAmountPaid > 0 ? "Partial" : "Unpaid";
    const remainingBalance = Math.max(order.totalAmount - nextAmountPaid, 0);
    const paymentId = randomUUID();
    const paidAt = new Date(input.date);

    await new sql.Request(transaction)
      .input("id", order.id)
      .input("amountPaid", nextAmountPaid)
      .input("paymentStatus", nextStatus)
      .query(
        "UPDATE [LaundryOrder] SET amountPaid = @amountPaid, paymentStatus = @paymentStatus, updatedAt = GETDATE() WHERE id = @id",
      );

    await new sql.Request(transaction)
      .input("id", paymentId)
      .input("orderId", order.id)
      .input("invoiceNo", order.invoiceNo)
      .input("customerName", order.customerName)
      .input("amount", input.amount)
      .input("date", paidAt)
      .input("method", input.method)
      .input("kind", input.kind)
      .input("status", nextStatus)
      .input("cashier", input.cashier)
      .input("remainingBalance", remainingBalance)
      .query(`
        INSERT INTO [PaymentRecord]
          (id, orderId, invoiceNo, customerName, amount, date, method, kind, status, cashier, remainingBalance, createdAt, updatedAt)
        VALUES
          (@id, @orderId, @invoiceNo, @customerName, @amount, @date, @method, @kind, @status, @cashier, @remainingBalance, GETDATE(), GETDATE())
      `);

    await transaction.commit();

    const data = await getSqlBootstrapData();
    const updatedOrder = data?.orders.find((item) => item.id === order.id);

    if (!updatedOrder) {
      throw new Error("Updated order not found");
    }

    return {
      order: updatedOrder,
      payment: {
        id: paymentId,
        orderId: order.id,
        invoiceNo: order.invoiceNo,
        customerName: order.customerName,
        amount: input.amount,
        date: paidAt.toISOString(),
        method: input.method,
        kind: input.kind,
        status: nextStatus,
        cashier: input.cashier,
        remainingBalance,
      },
    };
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}
