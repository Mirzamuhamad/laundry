import Link from "next/link";
import { ArrowRight, CircleDollarSign, Clock3, PackageCheck, WalletCards } from "lucide-react";
import { getDashboardData } from "@/lib/repository";
import { formatCompactNumber, formatCurrency, formatDate } from "@/lib/utils";
import { Badge, Card, CardContent, CardHeader, CardTitle } from "@/components/ui-kit";

export default async function DashboardPage() {
  const { metrics, orderBreakdown, recentOrders, recentPayments } = await getDashboardData();

  const highlightCards = [
    {
      label: "Order Aktif",
      value: formatCompactNumber(metrics.activeOrders),
      helper: `${metrics.totalOrders} transaksi`,
      icon: Clock3,
    },
    {
      label: "Revenue",
      value: formatCurrency(metrics.completedRevenue),
      helper: "Completed + PickedUp",
      icon: CircleDollarSign,
    },
    {
      label: "Outstanding",
      value: formatCurrency(metrics.outstandingBalance),
      helper: "Belum lunas",
      icon: WalletCards,
    },
    {
      label: "Profit",
      value: formatCurrency(metrics.netProfit),
      helper: "Revenue - expense",
      icon: PackageCheck,
    },
  ];

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="flex flex-col gap-4 p-6 lg:flex-row lg:items-center lg:justify-between">
          <h2 className="text-2xl font-semibold text-[var(--foreground)]">Dashboard</h2>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/orders"
              className="inline-flex items-center gap-2 rounded-2xl bg-[var(--primary)] px-4 py-3 text-sm font-semibold text-white shadow-[0_16px_40px_rgba(30,102,208,0.32)]"
            >
              Add New Order
              <ArrowRight className="size-4" />
            </Link>
            <Link
              href="/reports/financial"
              className="inline-flex items-center gap-2 rounded-2xl border border-[var(--border)] bg-white px-4 py-3 text-sm font-semibold text-[var(--foreground)]"
            >
              Financial Report
            </Link>
          </div>
        </CardContent>
      </Card>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {highlightCards.map((card) => {
          const Icon = card.icon;

          return (
            <Card key={card.label}>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <div className="text-sm text-[var(--muted-foreground)]">{card.label}</div>
                    <div className="text-2xl font-semibold">{card.value}</div>
                    <div className="text-sm text-[var(--muted-foreground)]">{card.helper}</div>
                  </div>
                  <div className="flex size-12 items-center justify-center rounded-2xl bg-[var(--primary-soft)] text-[var(--primary)]">
                    <Icon className="size-5" />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </section>

      <section className="grid gap-4 xl:grid-cols-[0.85fr_1.15fr]">
        <Card>
          <CardHeader>
            <CardTitle>Status Order</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {orderBreakdown.map((item) => {
              const max = Math.max(...orderBreakdown.map((entry) => entry.total), 1);
              return (
                <div key={item.status} className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span>{item.status}</span>
                    <span className="font-semibold">{item.total}</span>
                  </div>
                  <div className="h-2 rounded-full bg-[var(--muted)]">
                    <div
                      className="h-2 rounded-full bg-[linear-gradient(90deg,#1e66d0,#7bbcff)]"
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
            <CardTitle>Transaksi Terbaru</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 lg:grid-cols-2">
            <div className="space-y-3">
              <div className="text-sm font-semibold text-[var(--muted-foreground)]">Order</div>
              {recentOrders.slice(0, 3).map((order) => (
                <Link
                  key={order.id}
                  href={`/orders/${order.id}`}
                  className="block rounded-[22px] border border-[var(--border)] bg-white/80 p-4 transition hover:border-[var(--primary)]"
                >
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <div className="font-semibold">{order.customerName}</div>
                      <div className="text-sm text-[var(--muted-foreground)]">{order.invoiceNo}</div>
                    </div>
                    <Badge
                      variant={
                        order.paymentStatus === "Paid"
                          ? "green"
                          : order.paymentStatus === "Partial"
                            ? "amber"
                            : "red"
                      }
                    >
                      {order.paymentStatus}
                    </Badge>
                  </div>
                </Link>
              ))}
            </div>

            <div className="space-y-3">
              <div className="text-sm font-semibold text-[var(--muted-foreground)]">Pembayaran</div>
              {recentPayments.slice(0, 3).map((payment) => (
                <div
                  key={payment.id}
                  className="rounded-[22px] border border-[var(--border)] bg-white/80 p-4"
                >
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <div className="font-semibold">{payment.customerName}</div>
                      <div className="text-sm text-[var(--muted-foreground)]">
                        {payment.invoiceNo} - {payment.kind}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold">{formatCurrency(payment.amount)}</div>
                      <div className="text-sm text-[var(--muted-foreground)]">
                        {formatDate(payment.date)}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
