"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { orderFlow } from "@/lib/data";
import { useBootstrapData } from "@/lib/client-data";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableInner,
  TableRow,
} from "@/components/ui-kit";

export default function ReportsPage() {
  const params = useParams<{ report: string }>();
  const { data } = useBootstrapData();
  const [startDate, setStartDate] = useState("2026-04-01");
  const [endDate, setEndDate] = useState("2026-04-30");

  const isInRange = (value: string) => {
    const date = new Date(value).getTime();
    const start = new Date(startDate).getTime();
    const end = new Date(`${endDate}T23:59:59+07:00`).getTime();

    return date >= start && date <= end;
  };
  const summary = {
    orders: data.orders.filter((order) => isInRange(order.createdAt)),
    expenses: data.expenses.filter((expense) => isInRange(expense.date)),
  };
  const revenue = summary.orders
    .filter((order) => order.status === "Completed" || order.status === "PickedUp")
    .reduce((total, order) => total + order.totalAmount, 0);
  const expenseTotal = summary.expenses.reduce((total, expense) => total + expense.amount, 0);
  const orderStatusCount = orderFlow.map((status) => ({
    status,
    total: data.orders.filter((order) => order.status === status).length,
  }));
  const servicePerformance = Array.from(
    data.orders
      .flatMap((order) => order.items)
      .reduce((accumulator, item) => {
        const current = accumulator.get(item.name) ?? { service: item.name, orders: 0, revenue: 0 };
        current.orders += item.quantity;
        current.revenue += item.subtotal;
        accumulator.set(item.name, current);
        return accumulator;
      }, new Map<string, { service: string; orders: number; revenue: number }>())
      .values(),
  )
    .sort((left, right) => right.revenue - left.revenue)
    .slice(0, 5);

  const customerAggregator = new Map<string, { name: string; totalOrders: number; revenue: number }>();
  for (const order of data.orders) {
    const current = customerAggregator.get(order.customerName) ?? {
      name: order.customerName,
      totalOrders: 0,
      revenue: 0,
    };
    current.totalOrders += 1;
    current.revenue += order.totalAmount;
    customerAggregator.set(order.customerName, current);
  }
  const topCustomers = Array.from(customerAggregator.values()).sort(
    (left, right) => right.revenue - left.revenue,
  );

  const isFinancial = params.report === "financial";

  if (!["financial", "orders"].includes(params.report)) {
    return (
      <Card>
        <CardContent className="p-8">
          <div className="text-2xl font-semibold">Report tidak tersedia</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Filter Periode</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          <Input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} />
          <Input type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} />
          <div className="rounded-[22px] border border-[var(--border)] bg-white/80 p-4">
            <div className="text-sm text-[var(--muted-foreground)]">Orders in range</div>
            <div className="mt-2 text-2xl font-semibold">{summary.orders.length}</div>
          </div>
          <div className="rounded-[22px] border border-[var(--border)] bg-white/80 p-4">
            <div className="text-sm text-[var(--muted-foreground)]">Expenses in range</div>
            <div className="mt-2 text-2xl font-semibold">{summary.expenses.length}</div>
          </div>
        </CardContent>
      </Card>

      {isFinancial ? (
        <>
          <section className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardContent className="p-6">
                <div className="text-sm text-[var(--muted-foreground)]">Revenue</div>
                <div className="mt-2 text-3xl font-semibold">{formatCurrency(revenue)}</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <div className="text-sm text-[var(--muted-foreground)]">Expenses</div>
                <div className="mt-2 text-3xl font-semibold">{formatCurrency(expenseTotal)}</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <div className="text-sm text-[var(--muted-foreground)]">Net Profit</div>
                <div className="mt-2 text-3xl font-semibold">{formatCurrency(revenue - expenseTotal)}</div>
              </CardContent>
            </Card>
          </section>

          <section className="grid gap-4 xl:grid-cols-[1fr_1fr]">
            <Card>
              <CardHeader>
                <CardTitle>Revenue Orders</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableInner>
                    <TableHead>
                      <TableRow>
                        <TableHeaderCell>Invoice</TableHeaderCell>
                        <TableHeaderCell>Customer</TableHeaderCell>
                        <TableHeaderCell>Status</TableHeaderCell>
                        <TableHeaderCell>Nominal</TableHeaderCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {summary.orders
                        .filter((order) => ["Completed", "PickedUp"].includes(order.status))
                        .map((order) => (
                          <TableRow key={order.id}>
                            <TableCell>{order.invoiceNo}</TableCell>
                            <TableCell>{order.customerName}</TableCell>
                            <TableCell>{order.status}</TableCell>
                            <TableCell>{formatCurrency(order.totalAmount)}</TableCell>
                          </TableRow>
                        ))}
                    </TableBody>
                  </TableInner>
                </Table>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Expense Breakdown</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableInner>
                    <TableHead>
                      <TableRow>
                        <TableHeaderCell>Kategori</TableHeaderCell>
                        <TableHeaderCell>Tanggal</TableHeaderCell>
                        <TableHeaderCell>Catatan</TableHeaderCell>
                        <TableHeaderCell>Nominal</TableHeaderCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {summary.expenses.map((expense) => (
                        <TableRow key={expense.id}>
                          <TableCell>{expense.category}</TableCell>
                          <TableCell>{formatDate(expense.date)}</TableCell>
                          <TableCell>{expense.note}</TableCell>
                          <TableCell>{formatCurrency(expense.amount)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </TableInner>
                </Table>
              </CardContent>
            </Card>
          </section>
        </>
      ) : (
        <>
          <section className="grid gap-4 xl:grid-cols-[0.9fr_1.1fr]">
            <Card>
              <CardHeader>
                <CardTitle>Order Status Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {orderStatusCount.map((item) => {
                  const max = Math.max(...orderStatusCount.map((entry) => entry.total), 1);
                  return (
                    <div key={item.status} className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span>{item.status}</span>
                        <span className="font-semibold">{item.total}</span>
                      </div>
                      <div className="h-2 rounded-full bg-[var(--muted)]">
                        <div
                          className="h-2 rounded-full bg-[linear-gradient(90deg,#1e66d0,#7cc2ff)]"
                          style={{ width: `${(item.total / max) * 100}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Service Performance</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {servicePerformance.map((item, index) => (
                  <div key={item.service} className="rounded-[22px] border border-[var(--border)] bg-white/80 p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-xs uppercase tracking-[0.16em] text-[var(--muted-foreground)]">
                          Top {index + 1}
                        </div>
                        <div className="font-semibold">{item.service}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-semibold">{formatCurrency(item.revenue)}</div>
                        <div className="text-sm text-[var(--muted-foreground)]">{item.orders} unit</div>
                      </div>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </section>

          <Card>
            <CardHeader>
              <CardTitle>Top Customers</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableInner>
                  <TableHead>
                    <TableRow>
                      <TableHeaderCell>Customer</TableHeaderCell>
                      <TableHeaderCell>Total Order</TableHeaderCell>
                      <TableHeaderCell>Revenue</TableHeaderCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {topCustomers.map((customer) => (
                      <TableRow key={customer.name}>
                        <TableCell className="font-semibold">{customer.name}</TableCell>
                        <TableCell>{customer.totalOrders}</TableCell>
                        <TableCell>{formatCurrency(customer.revenue)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </TableInner>
              </Table>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
