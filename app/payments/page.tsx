"use client";

import { useState } from "react";
import {
  Bell,
  CalendarDays,
  CreditCard,
  Printer,
  Search,
  WalletCards,
  XCircle,
} from "lucide-react";
import {
  type LaundryOrder,
  type PaymentRecord,
  type PaymentStatus,
} from "@/lib/data";
import { useBootstrapData } from "@/lib/client-data";
import { useRole } from "@/components/app-shell";
import { formatCurrency, formatDate, formatTime } from "@/lib/utils";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Input,
} from "@/components/ui-kit";

function getDateKey(value: string) {
  return new Date(value).toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
}

function paymentVariant(status: PaymentStatus) {
  if (status === "Paid") return "green";
  if (status === "Partial") return "amber";
  return "red";
}

function buildReceipt(order: LaundryOrder) {
  return `
    <html>
      <head>
        <title>${order.invoiceNo}</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 24px; color: #0f172a; }
          .receipt { max-width: 360px; margin: 0 auto; border: 1px solid #dbe7f5; padding: 20px; }
          h1 { font-size: 18px; margin: 0 0 12px; }
          .row { display: flex; justify-content: space-between; margin: 8px 0; font-size: 13px; }
          .total { border-top: 1px solid #dbe7f5; padding-top: 12px; margin-top: 12px; font-weight: 700; }
        </style>
      </head>
      <body>
        <div class="receipt">
          <h1>BlueClean Laundry</h1>
          <div class="row"><span>Invoice</span><span>${order.invoiceNo}</span></div>
          <div class="row"><span>Customer</span><span>${order.customerName}</span></div>
          <div class="row"><span>Status</span><span>${order.status}</span></div>
          <div class="row"><span>Payment</span><span>${order.paymentStatus}</span></div>
          <div class="row total"><span>Total</span><span>${formatCurrency(order.totalAmount)}</span></div>
          <div class="row"><span>Dibayar</span><span>${formatCurrency(order.amountPaid)}</span></div>
          <div class="row"><span>Sisa</span><span>${formatCurrency(order.totalAmount - order.amountPaid)}</span></div>
        </div>
        <script>window.print();</script>
      </body>
    </html>
  `;
}

export default function PaymentsPage() {
  const { data } = useBootstrapData();
  const { role } = useRole();
  const [query, setQuery] = useState("");
  const [selectedDate, setSelectedDate] = useState("2026-04-17");
  const [showAll, setShowAll] = useState(false);
  const [methodFilter, setMethodFilter] = useState<"All" | PaymentRecord["method"]>("All");
  const [localOrders, setLocalOrders] = useState<Record<string, LaundryOrder>>({});
  const [localPayments, setLocalPayments] = useState<PaymentRecord[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<LaundryOrder | null>(null);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentRecord["method"]>("Cash");
  const [notificationText, setNotificationText] = useState("");

  const orders = data.orders.map((order) => localOrders[order.id] ?? order);
  const dueOrders = orders.filter((order) => showAll || getDateKey(order.dueDate) === selectedDate);
  const searchableOrders = dueOrders.filter((order) => {
    const text = `${order.invoiceNo} ${order.customerName}`.toLowerCase();
    return text.includes(query.toLowerCase());
  });
  const outstandingOrders = searchableOrders.filter((order) => order.totalAmount > order.amountPaid);
  const outstandingTotal = outstandingOrders.reduce(
    (total, order) => total + (order.totalAmount - order.amountPaid),
    0,
  );
  const payments = [...localPayments, ...data.payments].filter((payment) => {
    const text = `${payment.invoiceNo} ${payment.customerName}`.toLowerCase();
    const matchesQuery = text.includes(query.toLowerCase());
    const matchesMethod = methodFilter === "All" || payment.method === methodFilter;
    const matchesDate = showAll || getDateKey(payment.date) === selectedDate;
    return matchesQuery && matchesMethod && matchesDate;
  });
  const totalPaid = payments.reduce((total, payment) => total + payment.amount, 0);
  const canCancelTransaction = role === "Admin" || role === "Owner";

  async function handlePaymentUpdate() {
    if (!selectedOrder) return;

    const remaining = Math.max(selectedOrder.totalAmount - selectedOrder.amountPaid, 0);
    const amount = Math.min(Number(paymentAmount), remaining);

    if (!amount || amount <= 0) return;

    const result = await fetch(`/api/orders/${selectedOrder.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "payment",
        amount,
        method: paymentMethod,
        kind: amount >= remaining ? "Pelunasan" : "DP",
        cashier: selectedOrder.cashier,
        date: new Date().toISOString(),
      }),
    })
      .then((response) => {
        if (!response.ok) throw new Error("Failed to update payment");
        return response.json() as Promise<{ order: LaundryOrder; payment: PaymentRecord }>;
      })
      .catch(() => {
        const amountPaid = Math.min(selectedOrder.totalAmount, selectedOrder.amountPaid + amount);
        const paymentStatus: PaymentStatus =
          amountPaid >= selectedOrder.totalAmount ? "Paid" : amountPaid > 0 ? "Partial" : "Unpaid";
        const order = { ...selectedOrder, amountPaid, paymentStatus };
        const payment: PaymentRecord = {
          id: `pay-local-${Date.now()}`,
          orderId: selectedOrder.id,
          invoiceNo: selectedOrder.invoiceNo,
          customerName: selectedOrder.customerName,
          amount,
          date: new Date().toISOString(),
          method: paymentMethod,
          kind: amount >= remaining ? "Pelunasan" : "DP",
          status: paymentStatus,
          cashier: selectedOrder.cashier,
          remainingBalance: Math.max(selectedOrder.totalAmount - amountPaid, 0),
        };
        return { order, payment };
      });

    setLocalOrders((current) => ({ ...current, [result.order.id]: result.order }));
    setLocalPayments((current) => [result.payment, ...current]);
    setSelectedOrder(null);
    setPaymentAmount("");
  }

  function printReceipt(order: LaundryOrder) {
    const printWindow = window.open("", "_blank", "width=420,height=640");
    printWindow?.document.write(buildReceipt(order));
    printWindow?.document.close();
  }

  function sendNotification(order: LaundryOrder) {
    setNotificationText(
      `Notifikasi siap dikirim untuk ${order.customerName}: invoice ${order.invoiceNo}, sisa ${formatCurrency(
        order.totalAmount - order.amountPaid,
      )}.`,
    );
  }

  async function cancelTransaction(order: LaundryOrder) {
    const result = await fetch(`/api/orders/${order.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "status", status: "Canceled" }),
    })
      .then((response) => {
        if (!response.ok) throw new Error("Failed to cancel order");
        return response.json() as Promise<{ order: LaundryOrder }>;
      })
      .catch(() => ({ order: { ...order, status: "Canceled" as const } }));

    setLocalOrders((current) => ({ ...current, [result.order.id]: result.order }));
    setNotificationText(`Transaksi ${result.order.invoiceNo} dibatalkan oleh ${role}.`);
  }

  return (
    <div className="space-y-5">
      <section className="grid gap-4 xl:grid-cols-[1fr_0.8fr]">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle>Kalender Pembayaran</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 lg:grid-cols-[1fr_auto_auto]">
              <div className="flex items-center gap-2 rounded-2xl border border-[var(--border)] bg-white/90 px-3">
                <CalendarDays className="size-4 text-[var(--primary)]" />
                <Input
                  type="date"
                  value={selectedDate}
                  onChange={(event) => {
                    setSelectedDate(event.target.value);
                    setShowAll(false);
                  }}
                  className="border-0 bg-transparent px-0 focus:ring-0"
                />
              </div>
              <Button variant={showAll ? "default" : "outline"} onClick={() => setShowAll((value) => !value)}>
                {showAll ? "Semua Ditampilkan" : "Tampilkan Semua"}
              </Button>
              <select
                value={methodFilter}
                onChange={(event) => setMethodFilter(event.target.value as typeof methodFilter)}
                className="h-11 rounded-2xl border border-[var(--border)] bg-white/90 px-4 text-sm outline-none"
              >
                <option value="All">Semua metode</option>
                <option value="Cash">Cash</option>
                <option value="Transfer">Transfer</option>
                <option value="QRIS">QRIS</option>
              </select>
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              <div className="rounded-[18px] border border-[var(--border)] bg-white/80 p-4">
                <div className="text-sm text-[var(--muted-foreground)]">Order jatuh tempo</div>
                <div className="mt-1 text-2xl font-semibold">{searchableOrders.length}</div>
              </div>
              <div className="rounded-[18px] border border-[var(--border)] bg-white/80 p-4">
                <div className="text-sm text-[var(--muted-foreground)]">Outstanding</div>
                <div className="mt-1 text-2xl font-semibold">{formatCurrency(outstandingTotal)}</div>
              </div>
              <div className="rounded-[18px] border border-[var(--border)] bg-white/80 p-4">
                <div className="text-sm text-[var(--muted-foreground)]">Payment masuk</div>
                <div className="mt-1 text-2xl font-semibold">{formatCurrency(totalPaid)}</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle>Cari Invoice</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center gap-2 rounded-2xl border border-[var(--border)] bg-white/90 px-3">
              <Search className="size-4 text-[var(--muted-foreground)]" />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="border-0 bg-transparent px-0 focus:ring-0"
                placeholder="Cari customer atau invoice"
              />
            </div>
            {notificationText ? (
              <div className="rounded-[18px] border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-700">
                {notificationText}
              </div>
            ) : null}
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle>Order Jatuh Tempo</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3">
            {searchableOrders.map((order) => {
              const remaining = Math.max(order.totalAmount - order.amountPaid, 0);
              const progress = order.totalAmount ? Math.min((order.amountPaid / order.totalAmount) * 100, 100) : 0;

              return (
                <div key={order.id} className="rounded-[20px] border border-[var(--border)] bg-white/90 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="text-sm text-[var(--muted-foreground)]">{order.invoiceNo}</div>
                      <div className="text-lg font-semibold">{order.customerName}</div>
                      <div className="mt-1 text-sm text-[var(--muted-foreground)]">
                        Selesai {formatDate(order.dueDate)} - {order.status}
                      </div>
                    </div>
                    <Badge variant={paymentVariant(order.paymentStatus)}>{order.paymentStatus}</Badge>
                  </div>
                  <div className="mt-4 h-2 rounded-full bg-[var(--muted)]">
                    <div className="h-2 rounded-full bg-[linear-gradient(90deg,#1e66d0,#63b3ff)]" style={{ width: `${progress}%` }} />
                  </div>
                  <div className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
                    <div>
                      <div className="text-[var(--muted-foreground)]">Total</div>
                      <div className="font-semibold">{formatCurrency(order.totalAmount)}</div>
                    </div>
                    <div>
                      <div className="text-[var(--muted-foreground)]">Dibayar</div>
                      <div className="font-semibold">{formatCurrency(order.amountPaid)}</div>
                    </div>
                    <div>
                      <div className="text-[var(--muted-foreground)]">Sisa</div>
                      <div className="font-semibold">{formatCurrency(remaining)}</div>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Dialog open={selectedOrder?.id === order.id} onOpenChange={(open) => setSelectedOrder(open ? order : null)}>
                      <DialogTrigger asChild>
                        <Button size="sm" disabled={remaining <= 0}>
                          <WalletCards className="size-4" />
                          Update Bayar
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-[440px]">
                        <DialogHeader>
                          <DialogTitle>Update Pembayaran</DialogTitle>
                        </DialogHeader>
                        <div className="grid gap-4">
                          <div className="rounded-[18px] bg-[var(--muted)] p-4 text-sm">
                            <div className="flex justify-between">
                              <span className="text-[var(--muted-foreground)]">Sisa tagihan</span>
                              <span className="font-semibold">{formatCurrency(remaining)}</span>
                            </div>
                          </div>
                          <Input
                            type="number"
                            value={paymentAmount}
                            onChange={(event) => setPaymentAmount(event.target.value)}
                            placeholder="Nominal pembayaran"
                          />
                          <select
                            value={paymentMethod}
                            onChange={(event) => setPaymentMethod(event.target.value as PaymentRecord["method"])}
                            className="h-11 rounded-2xl border border-[var(--border)] bg-white px-4 text-sm outline-none"
                          >
                            <option value="Cash">Cash</option>
                            <option value="Transfer">Transfer</option>
                            <option value="QRIS">QRIS</option>
                          </select>
                          <div className="grid grid-cols-2 gap-3">
                            <Button variant="outline" onClick={() => setPaymentAmount(String(remaining))}>
                              Isi Sisa
                            </Button>
                            <Button onClick={handlePaymentUpdate}>Simpan</Button>
                          </div>
                        </div>
                      </DialogContent>
                    </Dialog>
                    <Button size="sm" variant="outline" onClick={() => printReceipt(order)}>
                      <Printer className="size-4" />
                      Cetak
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => sendNotification(order)}>
                      <Bell className="size-4" />
                      Notifikasi
                    </Button>
                  </div>
                </div>
              );
            })}
            {searchableOrders.length === 0 ? (
              <div className="rounded-[20px] border border-dashed border-[var(--border)] bg-white/70 p-8 text-center text-sm text-[var(--muted-foreground)]">
                Tidak ada order pada filter ini.
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle>History Transaksi</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {payments.map((payment) => (
              <div key={payment.id} className="rounded-[20px] border border-[var(--border)] bg-white/90 p-4">
                {(() => {
                  const relatedOrder = orders.find(
                    (order) => order.id === payment.orderId || order.invoiceNo === payment.invoiceNo,
                  );

                  return (
                    <>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="font-semibold">{payment.customerName}</div>
                          <div className="text-sm text-[var(--muted-foreground)]">{payment.invoiceNo}</div>
                        </div>
                        <Badge variant={relatedOrder?.status === "Canceled" ? "red" : paymentVariant(payment.status)}>
                          {relatedOrder?.status === "Canceled" ? "Canceled" : payment.status}
                        </Badge>
                      </div>
                      <div className="mt-3 flex items-center justify-between gap-3 text-sm">
                        <div className="inline-flex items-center gap-2 rounded-full bg-[var(--muted)] px-3 py-1 font-medium">
                          <CreditCard className="size-3.5" />
                          {payment.method} - {payment.kind}
                        </div>
                        <div className="text-right">
                          <div className="font-semibold">{formatCurrency(payment.amount)}</div>
                          <div className="text-xs text-[var(--muted-foreground)]">
                            {formatDate(payment.date)} {formatTime(payment.date)}
                          </div>
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {relatedOrder ? (
                          <>
                            <Button size="sm" variant="outline" onClick={() => printReceipt(relatedOrder)}>
                              <Printer className="size-4" />
                              Cetak
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => sendNotification(relatedOrder)}>
                              <Bell className="size-4" />
                              Notifikasi
                            </Button>
                          </>
                        ) : null}
                        {canCancelTransaction && relatedOrder && relatedOrder.status !== "Canceled" ? (
                          <Button size="sm" variant="outline" onClick={() => cancelTransaction(relatedOrder)}>
                            <XCircle className="size-4" />
                            Cancel
                          </Button>
                        ) : null}
                      </div>
                    </>
                  );
                })()}
              </div>
            ))}
            {payments.length === 0 ? (
              <div className="rounded-[20px] border border-dashed border-[var(--border)] bg-white/70 p-8 text-center text-sm text-[var(--muted-foreground)]">
                Belum ada transaksi pada filter ini.
              </div>
            ) : null}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
