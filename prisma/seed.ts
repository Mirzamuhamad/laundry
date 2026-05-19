import "dotenv/config";

import { randomUUID } from "crypto";
import sql from "mssql";
import {
  attendanceRecords,
  customers,
  expenses,
  orders,
  payments,
  products,
  serviceOptions,
  users,
} from "../lib/data";

type SqlParam = string | number | boolean | Date | null | undefined;

const connectionString = process.env.SQLSERVER_CONNECTION_STRING ?? "";

if (!connectionString) {
  throw new Error("SQLSERVER_CONNECTION_STRING is not configured");
}

function attendanceStatus(status: string) {
  return status === "On Time" ? "OnTime" : status;
}

async function execute(
  pool: sql.ConnectionPool,
  statement: string,
  parameters: Record<string, SqlParam> = {},
) {
  const request = pool.request();
  for (const [key, value] of Object.entries(parameters)) {
    request.input(key, value ?? null);
  }
  await request.query(statement);
}

async function main() {
  const pool: sql.ConnectionPool = await sql.connect(connectionString);

  await execute(pool, "DELETE FROM [PaymentRecord]");
  await execute(pool, "DELETE FROM [OrderItem]");
  await execute(pool, "DELETE FROM [LaundryOrder]");
  await execute(pool, "DELETE FROM [AttendanceRecord]");
  await execute(pool, "DELETE FROM [ExpenseRecord]");
  await execute(pool, "DELETE FROM [ServiceOption]");
  await execute(pool, "DELETE FROM [Product]");
  await execute(pool, "DELETE FROM [AppUser]");
  await execute(pool, "DELETE FROM [Customer]");

  for (const customer of customers) {
    await execute(
      pool,
      "INSERT INTO [Customer] (id, name, phone, address, tag, createdAt, updatedAt) VALUES (@id, @name, @phone, @address, @tag, GETDATE(), GETDATE())",
      { ...customer },
    );
  }

  for (const product of products) {
    await execute(
      pool,
      "INSERT INTO [Product] (id, name, type, price, unitLabel, imageUrl, turnaround, isActive, createdAt, updatedAt) VALUES (@id, @name, @type, @price, @unitLabel, @imageUrl, @turnaround, 1, GETDATE(), GETDATE())",
      { ...product, imageUrl: product.imageUrl ?? null },
    );
  }

  for (const [index, service] of serviceOptions.entries()) {
    await execute(
      pool,
      "INSERT INTO [ServiceOption] (id, label, turnaround, multiplier, accent, sortOrder, isActive, createdAt, updatedAt) VALUES (@id, @label, @turnaround, @multiplier, @accent, @sortOrder, 1, GETDATE(), GETDATE())",
      { ...service, sortOrder: index + 1 },
    );
  }

  for (const user of users) {
    await execute(
      pool,
      "INSERT INTO [AppUser] (id, username, name, role, shift, status, createdAt, updatedAt) VALUES (@id, @username, @name, @role, @shift, @status, GETDATE(), GETDATE())",
      { ...user },
    );
  }

  for (const order of orders) {
    const { items: orderItems, ...orderFields } = order;
    await execute(
      pool,
      `INSERT INTO [LaundryOrder]
        (id, invoiceNo, customerId, customerName, createdAt, dueDate, cashier, status, paymentStatus, notes, amountPaid, totalAmount, totalWeight, updatedAt)
       VALUES
        (@id, @invoiceNo, @customerId, @customerName, @createdAt, @dueDate, @cashier, @status, @paymentStatus, @notes, @amountPaid, @totalAmount, @totalWeight, GETDATE())`,
      {
        ...orderFields,
        createdAt: new Date(order.createdAt),
        dueDate: new Date(order.dueDate),
      },
    );

    for (const item of orderItems) {
      await execute(
        pool,
        "INSERT INTO [OrderItem] (id, orderId, productId, name, quantity, price, subtotal, unitLabel) VALUES (@id, @orderId, @productId, @name, @quantity, @price, @subtotal, @unitLabel)",
        {
          id: randomUUID(),
          orderId: order.id,
          ...item,
        },
      );
    }
  }

  for (const payment of payments) {
    await execute(
      pool,
      `INSERT INTO [PaymentRecord]
        (id, orderId, invoiceNo, customerName, amount, date, method, kind, status, cashier, remainingBalance, createdAt, updatedAt)
       VALUES
        (@id, @orderId, @invoiceNo, @customerName, @amount, @date, @method, @kind, @status, @cashier, @remainingBalance, GETDATE(), GETDATE())`,
      { ...payment, date: new Date(payment.date) },
    );
  }

  for (const expense of expenses) {
    await execute(
      pool,
      "INSERT INTO [ExpenseRecord] (id, category, amount, date, note, createdBy, createdAt, updatedAt) VALUES (@id, @category, @amount, @date, @note, @createdBy, GETDATE(), GETDATE())",
      { ...expense, date: new Date(expense.date) },
    );
  }

  for (const attendance of attendanceRecords) {
    await execute(
      pool,
      `INSERT INTO [AttendanceRecord]
        (id, userId, employeeName, role, date, clockIn, clockOut, photoLabel, status, location, createdAt, updatedAt)
       VALUES
        (@id, @userId, @employeeName, @role, @date, @clockIn, @clockOut, @photoLabel, @status, @location, GETDATE(), GETDATE())`,
      {
        ...attendance,
        date: new Date(attendance.date),
        clockIn: new Date(attendance.clockIn),
        clockOut: attendance.clockOut ? new Date(attendance.clockOut) : null,
        status: attendanceStatus(attendance.status),
      },
    );
  }

  await pool.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
