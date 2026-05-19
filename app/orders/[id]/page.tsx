"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, CircleDot, Printer, WalletCards } from "lucide-react";
import { orderFlow, type LaundryOrder, type PaymentRecord } from "@/lib/data";
import { useBootstrapData } from "@/lib/client-data";
import { formatCurrency, formatDate } from "@/lib/utils";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableInner,
  TableRow,
} from "@/components/ui-kit";

const processFlow = orderFlow.filter((status) =>
  ["Received", "Washing", "Ironing", "Completed"].includes(status),
);

export default function OrderDetailPage() {
  const params = useParams<{ id: string }>();
  const { data } = useBootstrapData();
  const [localOrder, setLocalOrder] = useState<LaundryOrder | null>(null);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentRecord["method"]>("Cash");
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const sourceOrder = data.orders.find((item) => item.id === params.id || item.invoiceNo === params.id);
  const order = localOrder ?? sourceOrder;

  if (!order) {
    return (
      <Card>
        <CardContent className="flex flex-col items-start gap-4 p-8">
          <div className="text-2xl font-semibold">Order tidak ditemukan</div>
          <Link href="/orders" className="rounded-2xl bg-[var(--primary)] px-4 py-3 text-sm font-semibold text-white">
            Kembali ke daftar order
          </Link>
        </CardContent>
      </Card>
    );
  }

  const activeIndex = processFlow.indexOf(order.status);
  const payableAmount = Math.max(order.totalAmount - order.amountPaid, 0);
  const nextStatus =
    order.status === "Canceled" || order.status === "Completed"
      ? null
      : processFlow[activeIndex + 1] ?? null;
  const progress = order.totalAmount > 0 ? Math.min((order.amountPaid / order.totalAmount) * 100, 100) : 0;
  const currentOrder: LaundryOrder = order;

  async function handleNextStatus() {
    if (!nextStatus) {
      return;
    }

    const result = await fetch(`/api/orders/${currentOrder.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "status", status: nextStatus }),
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error("Failed to update status");
        }

        return response.json() as Promise<{ order: LaundryOrder }>;
      })
      .catch(() => ({ order: { ...currentOrder, status: nextStatus } }));

    setLocalOrder(result.order);
  }

  async function handlePaymentUpdate() {
    const amount = Math.min(Number(paymentAmount), payableAmount);

    if (!amount || amount <= 0) {
      return;
    }

    const result = await fetch(`/api/orders/${currentOrder.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "payment",
        amount,
        method: paymentMethod,
        kind: amount >= payableAmount ? "Pelunasan" : "DP",
        cashier: currentOrder.cashier,
        date: new Date().toISOString(),
      }),
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error("Failed to update payment");
        }

        return response.json() as Promise<{ order: LaundryOrder }>;
      })
      .catch(() => {
        const nextAmountPaid = Math.min(currentOrder.totalAmount, currentOrder.amountPaid + amount);
        return {
          order: {
            ...currentOrder,
            amountPaid: nextAmountPaid,
            paymentStatus:
              nextAmountPaid >= currentOrder.totalAmount ? "Paid" : nextAmountPaid > 0 ? "Partial" : "Unpaid",
          } satisfies LaundryOrder,
        };
      });

    setLocalOrder(result.order);
    setPaymentAmount("");
    setIsPaymentOpen(false);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/orders"
          className="inline-flex items-center gap-2 rounded-2xl border border-[var(--border)] bg-white/90 px-4 py-3 text-sm font-medium"
        >
          <ArrowLeft className="size-4" />
          Kembali
        </Link>
        <div className="flex flex-wrap gap-3">
          <button className="inline-flex items-center gap-2 rounded-2xl border border-[var(--border)] bg-white/90 px-4 py-3 text-sm font-medium">
            <Printer className="size-4" />
            Print
          </button>
          <Button onClick={handleNextStatus} disabled={!nextStatus}>
            {nextStatus ? `Proses ke ${nextStatus}` : "Order Complete"}
            {nextStatus ? <ArrowRight className="size-4" /> : <CheckCircle2 className="size-4" />}
          </Button>
        </div>
      </div>

      <section className="grid gap-4 lg:grid-cols-[1.25fr_0.75fr]">
        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-4 pb-3">
            <div>
              <CardTitle>{order.invoiceNo}</CardTitle>
              <div className="mt-1 text-sm text-[var(--muted-foreground)]">{order.customerName}</div>
            </div>
            <Badge variant={order.status === "Canceled" ? "red" : order.status === "Completed" ? "green" : "blue"}>
              {order.status}
            </Badge>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-4">
            {[
              ["Total", formatCurrency(order.totalAmount)],
              ["Dibayar", formatCurrency(order.amountPaid)],
              ["Sisa", formatCurrency(payableAmount)],
              ["Due", formatDate(order.dueDate)],
            ].map(([label, value]) => (
              <div key={label} className="rounded-[18px] border border-[var(--border)] bg-white/80 p-4">
                <div className="text-xs text-[var(--muted-foreground)]">{label}</div>
                <div className="mt-1 text-base font-semibold">{value}</div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle>Pembayaran</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="rounded-[20px] bg-[linear-gradient(180deg,#eff6ff,#dbeafe)] p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm text-[var(--muted-foreground)]">Progress bayar</div>
                  <div className="mt-1 text-2xl font-semibold">{formatCurrency(order.amountPaid)}</div>
                </div>
                <Badge variant={order.paymentStatus === "Paid" ? "green" : order.paymentStatus === "Partial" ? "amber" : "red"}>
                  {order.paymentStatus}
                </Badge>
              </div>
              <div className="mt-4 h-2 rounded-full bg-white/75">
                <div
                  className="h-2 rounded-full bg-[linear-gradient(90deg,#1e66d0,#63b3ff)]"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
            <Dialog open={isPaymentOpen} onOpenChange={setIsPaymentOpen}>
              <DialogTrigger asChild>
                <Button className="w-full" disabled={payableAmount <= 0}>
                  <WalletCards className="size-4" />
                  Update Pembayaran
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
                      <span className="font-semibold">{formatCurrency(payableAmount)}</span>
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
                    <Button variant="outline" onClick={() => setPaymentAmount(String(payableAmount))}>
                      Isi Sisa
                    </Button>
                    <Button onClick={handlePaymentUpdate}>
                      Simpan Bayar
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle>Timeline</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {processFlow.map((step, index) => {
              const isCanceled = order.status === "Canceled";
              const completed = !isCanceled && index <= activeIndex;
              const current = step === order.status;

              return (
                <div key={step} className="flex items-center gap-3 rounded-[18px] border border-[var(--border)] bg-white/80 p-3">
                  <div
                    className={`flex size-8 items-center justify-center rounded-full ${
                      current
                        ? "bg-[var(--primary)] text-white"
                        : completed
                          ? "bg-emerald-100 text-emerald-600"
                          : "bg-[var(--muted)] text-[var(--muted-foreground)]"
                    }`}
                  >
                    <CircleDot className="size-4" />
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="font-semibold">{step}</div>
                    {current ? (
                      <Badge variant={isCanceled ? "red" : "blue"}>{isCanceled ? "Stop" : "Current"}</Badge>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle>Info Order</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-[18px] border border-[var(--border)] bg-white/80 p-4 text-sm text-[var(--muted-foreground)]">
              {order.notes}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-[18px] border border-[var(--border)] bg-white/80 p-4">
                <div className="text-sm text-[var(--muted-foreground)]">Cashier</div>
                <div className="mt-2 font-semibold">{order.cashier}</div>
              </div>
              <div className="rounded-[18px] border border-[var(--border)] bg-white/80 p-4">
                <div className="text-sm text-[var(--muted-foreground)]">Tanggal</div>
                <div className="mt-2 font-semibold">{formatDate(order.createdAt)}</div>
              </div>
              <div className="rounded-[18px] border border-[var(--border)] bg-white/80 p-4">
                <div className="text-sm text-[var(--muted-foreground)]">Jatuh tempo</div>
                <div className="mt-2 font-semibold">{formatDate(order.dueDate)}</div>
              </div>
              <div className="rounded-[18px] border border-[var(--border)] bg-white/80 p-4">
                <div className="text-sm text-[var(--muted-foreground)]">Berat</div>
                <div className="mt-2 font-semibold">{order.totalWeight ? `${order.totalWeight} kg` : "Satuan"}</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Item Order</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableInner>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Layanan</TableHeaderCell>
                  <TableHeaderCell>Qty</TableHeaderCell>
                  <TableHeaderCell>Harga</TableHeaderCell>
                  <TableHeaderCell>Subtotal</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {order.items.map((item) => (
                  <TableRow key={`${order.id}-${item.productId}`}>
                    <TableCell>
                      <div className="font-semibold">{item.name}</div>
                      <div className="text-xs text-[var(--muted-foreground)]">{item.unitLabel}</div>
                    </TableCell>
                    <TableCell>{item.quantity}</TableCell>
                    <TableCell>{formatCurrency(item.price)}</TableCell>
                    <TableCell>{formatCurrency(item.subtotal)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </TableInner>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
