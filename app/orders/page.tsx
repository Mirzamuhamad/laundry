"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
  ArrowUpRight,
  Minus,
  Plus,
  Search,
  ShoppingCart,
  Trash2,
} from "lucide-react";
import {
  orderFlow,
  type Customer,
  type LaundryOrder,
  type OrderStatus,
  type PaymentStatus,
  type Product,
  type ServiceOption,
  type ServiceOptionId,
} from "@/lib/data";
import { useBootstrapData } from "@/lib/client-data";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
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
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
} from "@/components/ui-kit";

type CartItem = {
  id: string;
  productId: string;
  quantity: number;
  serviceId: ServiceOptionId;
};

const today = "2026-04-17";

function orderVariant(status: OrderStatus) {
  switch (status) {
    case "Received":
      return "blue";
    case "Washing":
      return "cyan";
    case "Ironing":
      return "amber";
    case "Completed":
      return "green";
    case "PickedUp":
      return "slate";
    case "Canceled":
      return "red";
  }
}

function paymentVariant(status: PaymentStatus) {
  switch (status) {
    case "Paid":
      return "green";
    case "Partial":
      return "amber";
    case "Unpaid":
      return "red";
  }
}

function getServiceLeadHours(serviceId: ServiceOptionId) {
  switch (serviceId) {
    case "express-6h":
      return 6;
    case "fast-24h":
      return 24;
    case "regular-3d":
      return 72;
  }
}

function getProduct(productList: Product[], productId: string) {
  return productList.find((product) => product.id === productId) as Product;
}

function getService(serviceList: ServiceOption[], serviceId: ServiceOptionId) {
  return serviceList.find((service) => service.id === serviceId) as ServiceOption;
}

function getServiceShortLabel(serviceId: ServiceOptionId) {
  switch (serviceId) {
    case "express-6h":
      return "6 Jam";
    case "fast-24h":
      return "24 Jam";
    case "regular-3d":
      return "3 Hari";
  }
}

export default function OrdersPage() {
  const { data } = useBootstrapData();
  const [createdOrders, setCreatedOrders] = useState<LaundryOrder[]>([]);
  const [activeTab, setActiveTab] = useState("pos");
  const [productQuery, setProductQuery] = useState("");
  const [listQuery, setListQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<OrderStatus | "All">("All");
  const [paymentFilter, setPaymentFilter] = useState<PaymentStatus | "All">("All");
  const [localCustomers, setLocalCustomers] = useState<Customer[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const [customerQuery, setCustomerQuery] = useState("");
  const [customerPickerOpen, setCustomerPickerOpen] = useState(false);
  const [isCustomerDialogOpen, setIsCustomerDialogOpen] = useState(false);
  const [customerDraft, setCustomerDraft] = useState({
    name: "",
    phone: "",
    address: "",
    tag: "Regular",
  });
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>("Unpaid");
  const [notes, setNotes] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);

  const savedOrders = [...createdOrders, ...data.orders];
  const customers = [...localCustomers, ...data.customers];
  const selectedCustomer = customers.find((customer) => customer.id === selectedCustomerId);
  const filteredCustomers = customers
    .filter((customer) =>
      `${customer.name} ${customer.phone} ${customer.address} ${customer.tag}`
        .toLowerCase()
        .includes(customerQuery.toLowerCase()),
    )
    .slice(0, 8);

  const filteredProducts = data.products.filter((product) =>
    `${product.name} ${product.type}`.toLowerCase().includes(productQuery.toLowerCase()),
  );

  const filteredOrders = savedOrders.filter((order) => {
    const matchesQuery =
      order.customerName.toLowerCase().includes(listQuery.toLowerCase()) ||
      order.invoiceNo.toLowerCase().includes(listQuery.toLowerCase());
    const matchesStatus = statusFilter === "All" || order.status === statusFilter;
    const matchesPayment = paymentFilter === "All" || order.paymentStatus === paymentFilter;

    return matchesQuery && matchesStatus && matchesPayment;
  });

  const cartDetails = cart.map((item) => {
    const product = getProduct(data.products, item.productId);
    const service = getService(data.serviceOptions, item.serviceId);
    const unitPrice = Math.round(product.price * service.multiplier);
    const subtotal = unitPrice * item.quantity;

    return {
      ...item,
      product,
      service,
      unitPrice,
      subtotal,
    };
  });

  const cartTotal = cartDetails.reduce((total, item) => total + item.subtotal, 0);
  const itemCount = cartDetails.reduce((total, item) => total + item.quantity, 0);

  function addToCart(productId: string) {
    setCart((current) => {
      const existingItem = current.find((item) => item.productId === productId);

      if (existingItem) {
        return current.map((item) =>
          item.id === existingItem.id ? { ...item, quantity: item.quantity + 1 } : item,
        );
      }

      return [
        ...current,
        {
          id: `cart-${current.length + 1}-${productId}`,
          productId,
          quantity: 1,
          serviceId: "fast-24h",
        },
      ];
    });
  }

  function updateCartQuantity(itemId: string, nextQuantity: number) {
    if (nextQuantity <= 0) {
      setCart((current) => current.filter((item) => item.id !== itemId));
      return;
    }

    setCart((current) =>
      current.map((item) => (item.id === itemId ? { ...item, quantity: nextQuantity } : item)),
    );
  }

  function updateCartService(itemId: string, serviceId: ServiceOptionId) {
    setCart((current) =>
      current.map((item) => (item.id === itemId ? { ...item, serviceId } : item)),
    );
  }

  function removeCartItem(itemId: string) {
    setCart((current) => current.filter((item) => item.id !== itemId));
  }

  async function handleCreateOrder() {
    if (!selectedCustomer || cartDetails.length === 0) {
      return;
    }

    const nextIndex = savedOrders.length + 1;
    const invoiceNo = `INV-240417-${String(nextIndex).padStart(3, "0")}`;
    const maxLeadHours = Math.max(...cartDetails.map((item) => getServiceLeadHours(item.serviceId)));
    const dueDate = new Date(`${today}T10:00:00+07:00`);
    dueDate.setHours(dueDate.getHours() + maxLeadHours);

    const amountPaid =
      paymentStatus === "Paid" ? cartTotal : paymentStatus === "Partial" ? Math.round(cartTotal / 2) : 0;

    const nextOrderPayload = {
      id: `order-local-${nextIndex}`,
      invoiceNo,
      customerId: selectedCustomer.id,
      customerName: selectedCustomer.name,
      createdAt: `${today}T10:00:00+07:00`,
      dueDate: dueDate.toISOString(),
      cashier: "Dewi Lestari",
      status: "Received" as OrderStatus,
      paymentStatus,
      notes:
        notes ||
        `Layanan dipilih: ${cartDetails
          .map((item) => `${item.product.name} - ${item.service.label}`)
          .join(", ")}`,
      amountPaid,
      totalAmount: cartTotal,
      totalWeight: cartDetails.reduce(
        (total, item) =>
          total + (item.product.type === "Kiloan" ? item.quantity : 0),
        0,
      ),
      items: cartDetails.map((item) => ({
        productId: item.product.id,
        name: `${item.product.name} - ${item.service.label}`,
        quantity: item.quantity,
        price: item.unitPrice,
        subtotal: item.subtotal,
        unitLabel: item.product.type === "Kiloan" ? "kg" : "pcs",
        serviceId: item.service.id,
        serviceLabel: item.service.label,
        serviceMultiplier: item.service.multiplier,
      })),
    };

    const nextOrder = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(nextOrderPayload),
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error("Failed to create order");
        }

        return response.json() as Promise<LaundryOrder>;
      })
      .catch(() => nextOrderPayload);

    setCreatedOrders((current) => [nextOrder, ...current]);
    setCart([]);
    setSelectedCustomerId("");
    setPaymentStatus("Unpaid");
    setNotes("");
    setActiveTab("list");
    setListQuery(invoiceNo);
  }

  async function handleCreateCustomer() {
    if (!customerDraft.name.trim()) {
      return;
    }

    const payload = {
      name: customerDraft.name,
      phone: customerDraft.phone || "-",
      address: customerDraft.address || "-",
      tag: customerDraft.tag || "Regular",
    };
    const customer = await fetch("/api/customers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error("Failed to create customer");
        }

        return response.json() as Promise<Customer>;
      })
      .catch(() => ({ id: `cust-local-${Date.now()}`, ...payload }));

    setLocalCustomers((current) => [customer, ...current]);
    setSelectedCustomerId(customer.id);
    setCustomerQuery(customer.name);
    setCustomerPickerOpen(false);
    setCustomerDraft({ name: "", phone: "", address: "", tag: "Regular" });
    setIsCustomerDialogOpen(false);
  }

  function selectCustomer(customer: Customer) {
    setSelectedCustomerId(customer.id);
    setCustomerQuery(customer.name);
    setCustomerPickerOpen(false);
  }

  return (
    <div className="space-y-5">
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList>
            <TabsTrigger value="pos">POS Order</TabsTrigger>
            <TabsTrigger value="list">List Order</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="pos" className="space-y-5">
          <section className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
            <Card>
              <CardHeader className="p-5 pb-3">
                <CardTitle>Product Catalog</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 px-5 pb-5">
                <div className="flex items-center gap-2 rounded-2xl border border-[var(--border)] bg-white/90 px-3">
                  <Search className="size-4 text-[var(--muted-foreground)]" />
                  <Input
                    value={productQuery}
                    onChange={(event) => setProductQuery(event.target.value)}
                    className="border-0 bg-transparent px-0 focus:ring-0"
                    placeholder="Cari produk laundry"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                  {filteredProducts.map((product) => (
                    <button
                      key={product.id}
                      type="button"
                      onClick={() => addToCart(product.id)}
                      className="overflow-hidden rounded-[22px] border border-[var(--border)] bg-white text-left transition hover:-translate-y-0.5 hover:border-[var(--primary)] hover:shadow-[0_16px_28px_rgba(24,76,150,0.1)]"
                    >
                      <div className="relative h-28 w-full bg-[linear-gradient(180deg,#eef6ff,#dbeeff)]">
                        <Image
                          src={product.imageUrl ?? "/images/laundry-kiloan.svg"}
                          alt={product.name}
                          fill
                          className="object-cover"
                        />
                      </div>
                      <div className="space-y-2.5 p-3.5">
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <div className="line-clamp-1 text-[15px] font-semibold">{product.name}</div>
                            <div className="text-xs text-[var(--muted-foreground)]">{product.type}</div>
                          </div>
                          <Badge variant={product.type === "Kiloan" ? "blue" : "cyan"}>
                            {product.unitLabel}
                          </Badge>
                        </div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[var(--muted-foreground)]">Harga dasar</span>
                          <span className="font-semibold">{formatCurrency(product.price)}</span>
                        </div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[var(--muted-foreground)]">Default</span>
                          <span className="font-medium">{product.turnaround}</span>
                        </div>
                        <div className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--primary-soft)] px-3 py-2 text-xs font-semibold text-[var(--primary-strong)]">
                          <Plus className="size-4" />
                          Tambah ke cart
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="p-5 pb-3">
                <div className="flex items-center justify-between gap-3">
                  <CardTitle>Shopping Cart</CardTitle>
                  <div className="flex size-10 items-center justify-center rounded-2xl bg-[var(--primary-soft)] text-[var(--primary)]">
                    <ShoppingCart className="size-4.5" />
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 px-5 pb-5">
                <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
                  <div className="relative">
                    <div className="flex items-center gap-2 rounded-2xl border border-[var(--border)] bg-white px-3">
                      <Search className="size-4 text-[var(--muted-foreground)]" />
                      <Input
                        value={customerQuery}
                        onChange={(event) => {
                          setCustomerQuery(event.target.value);
                          setSelectedCustomerId("");
                          setCustomerPickerOpen(true);
                        }}
                        onFocus={() => setCustomerPickerOpen(true)}
                        className="border-0 bg-transparent px-0 focus:ring-0"
                        placeholder="Cari customer"
                      />
                    </div>
                    {customerPickerOpen ? (
                      <div className="absolute left-0 right-0 top-[calc(100%+8px)] z-20 overflow-hidden rounded-[20px] border border-[var(--border)] bg-white shadow-[0_18px_44px_rgba(24,76,150,0.14)]">
                        {filteredCustomers.length ? (
                          filteredCustomers.map((customer) => (
                            <button
                              key={customer.id}
                              type="button"
                              onClick={() => selectCustomer(customer)}
                              className="block w-full border-b border-[var(--border)] px-4 py-3 text-left text-sm last:border-b-0 hover:bg-[var(--primary-soft)]"
                            >
                              <div className="font-semibold">{customer.name}</div>
                              <div className="text-xs text-[var(--muted-foreground)]">
                                {customer.phone} - {customer.tag}
                              </div>
                            </button>
                          ))
                        ) : (
                          <div className="px-4 py-4 text-sm text-[var(--muted-foreground)]">
                            Customer tidak ditemukan.
                          </div>
                        )}
                      </div>
                    ) : null}
                  </div>
                  <Dialog open={isCustomerDialogOpen} onOpenChange={setIsCustomerDialogOpen}>
                    <DialogTrigger asChild>
                      <Button variant="outline" type="button">
                        <Plus className="size-4" />
                        Customer
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-[460px]">
                      <DialogHeader>
                        <DialogTitle>Tambah Customer</DialogTitle>
                      </DialogHeader>
                      <div className="grid gap-3">
                        <Input
                          value={customerDraft.name}
                          onChange={(event) => setCustomerDraft((current) => ({ ...current, name: event.target.value }))}
                          placeholder="Nama customer"
                        />
                        <Input
                          value={customerDraft.phone}
                          onChange={(event) => setCustomerDraft((current) => ({ ...current, phone: event.target.value }))}
                          placeholder="Nomor telepon"
                        />
                        <Input
                          value={customerDraft.address}
                          onChange={(event) => setCustomerDraft((current) => ({ ...current, address: event.target.value }))}
                          placeholder="Alamat"
                        />
                        <Input
                          value={customerDraft.tag}
                          onChange={(event) => setCustomerDraft((current) => ({ ...current, tag: event.target.value }))}
                          placeholder="Tag customer"
                        />
                        <Button onClick={handleCreateCustomer}>Simpan Customer</Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <select
                    value={paymentStatus}
                    onChange={(event) => setPaymentStatus(event.target.value as PaymentStatus)}
                    className="h-11 rounded-2xl border border-[var(--border)] bg-white px-4 text-sm outline-none"
                  >
                    <option value="Unpaid">Unpaid</option>
                    <option value="Partial">Partial</option>
                    <option value="Paid">Paid</option>
                  </select>
                  <div className="rounded-2xl border border-[var(--border)] bg-white/80 px-4 py-3 text-sm">
                    {selectedCustomer ? (
                      <div>
                        <div className="font-semibold">{selectedCustomer.name}</div>
                        <div className="text-xs text-[var(--muted-foreground)]">{selectedCustomer.address}</div>
                      </div>
                    ) : (
                      <span className="text-[var(--muted-foreground)]">Customer belum dipilih</span>
                    )}
                  </div>
                </div>

                <Textarea
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="Catatan order, contoh: pisahkan pakaian putih"
                  className="min-h-[72px]"
                />

                <div className="space-y-2.5">
                  {cartDetails.length === 0 ? (
                    <div className="rounded-[20px] border border-dashed border-[var(--border)] bg-[var(--muted)]/60 px-5 py-7 text-center text-sm text-[var(--muted-foreground)]">
                      Cart masih kosong. Klik produk di sebelah kiri untuk mulai membuat order POS.
                    </div>
                  ) : (
                    cartDetails.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-[20px] border border-[var(--border)] bg-white/90 p-3.5"
                      >
                        <div className="flex items-start gap-3">
                          <div className="relative h-16 w-16 overflow-hidden rounded-[16px] bg-[var(--muted)]">
                            <Image
                              src={item.product.imageUrl ?? "/images/laundry-kiloan.svg"}
                              alt={item.product.name}
                              fill
                              className="object-cover"
                            />
                          </div>
                          <div className="min-w-0 flex-1 space-y-2.5">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="text-sm font-semibold">{item.product.name}</div>
                                <div className="text-xs text-[var(--muted-foreground)]">
                                  {formatCurrency(item.unitPrice)} {item.product.unitLabel}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => removeCartItem(item.id)}
                                className="rounded-xl p-2 text-[var(--muted-foreground)] transition hover:bg-[var(--muted)] hover:text-[var(--danger)]"
                              >
                                <Trash2 className="size-4" />
                              </button>
                            </div>

                            <div className="grid gap-2.5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--muted-foreground)]">
                                  Waktu layanan
                                </div>
                                <div className="text-xs text-[var(--muted-foreground)]">
                                  {item.service.turnaround}
                                </div>
                              </div>
                              <div className="flex flex-wrap gap-2">
                                {data.serviceOptions.map((service) => (
                                  <button
                                    key={service.id}
                                    type="button"
                                    onClick={() => updateCartService(item.id, service.id)}
                                    className={cn(
                                      "inline-flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-xs font-semibold transition",
                                      item.serviceId === service.id
                                        ? "border-[var(--primary)] bg-[var(--primary)] text-white"
                                        : "border-[var(--border)] bg-[var(--muted)]/70 text-[var(--muted-foreground)] hover:border-[var(--primary)] hover:text-[var(--primary)]",
                                    )}
                                  >
                                    <span>{getServiceShortLabel(service.id)}</span>
                                    <span className={cn("rounded-full px-1.5 py-0.5 text-[10px]", item.serviceId === service.id ? "bg-white/20 text-white" : service.accent)}>
                                      x{service.multiplier}
                                    </span>
                                  </button>
                                ))}
                              </div>

                              <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center gap-1 rounded-2xl border border-[var(--border)] bg-[var(--muted)]/60 px-1.5 py-1.5">
                                  <button
                                    type="button"
                                    onClick={() => updateCartQuantity(item.id, item.quantity - 1)}
                                    className="rounded-xl p-1.5 text-[var(--foreground)] transition hover:bg-white"
                                  >
                                    <Minus className="size-3.5" />
                                  </button>
                                  <div className="w-7 text-center text-sm font-semibold">
                                    {item.quantity}
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                                    className="rounded-xl p-1.5 text-[var(--foreground)] transition hover:bg-white"
                                  >
                                    <Plus className="size-3.5" />
                                  </button>
                                </div>

                                <div className="text-right">
                                  <div className="text-[11px] uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
                                    Subtotal
                                  </div>
                                  <div className="mt-0.5 text-base font-semibold">
                                    {formatCurrency(item.subtotal)}
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div className="rounded-[22px] bg-[linear-gradient(180deg,#eff6ff,#deefff)] p-4">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-[var(--muted-foreground)]">Total item</span>
                      <span className="font-semibold">{itemCount}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-[var(--muted-foreground)]">Status pembayaran</span>
                      <Badge variant={paymentVariant(paymentStatus)}>{paymentStatus}</Badge>
                    </div>
                    <div className="flex items-center justify-between border-t border-white/70 pt-2.5">
                      <span className="text-sm font-semibold text-[var(--foreground)]">Grand Total</span>
                      <span className="text-xl font-semibold text-[var(--foreground)]">
                        {formatCurrency(cartTotal)}
                      </span>
                    </div>
                  </div>
                  <Button
                    className="mt-3 w-full"
                    onClick={handleCreateOrder}
                    disabled={!selectedCustomer || cartDetails.length === 0}
                  >
                    Buat Order dari POS
                  </Button>
                </div>
              </CardContent>
            </Card>
          </section>
        </TabsContent>

        <TabsContent value="list" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Order List</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 lg:grid-cols-[1.4fr_1fr_1fr]">
                <div className="flex items-center gap-2 rounded-2xl border border-[var(--border)] bg-white/90 px-3">
                  <Search className="size-4 text-[var(--muted-foreground)]" />
                  <Input
                    value={listQuery}
                    onChange={(event) => setListQuery(event.target.value)}
                    className="border-0 bg-transparent px-0 focus:ring-0"
                    placeholder="Cari customer atau invoice"
                  />
                </div>
                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value as OrderStatus | "All")}
                  className="h-11 rounded-2xl border border-[var(--border)] bg-white/90 px-4 text-sm outline-none"
                >
                  <option value="All">Semua status order</option>
                  {orderFlow.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
                <select
                  value={paymentFilter}
                  onChange={(event) => setPaymentFilter(event.target.value as PaymentStatus | "All")}
                  className="h-11 rounded-2xl border border-[var(--border)] bg-white/90 px-4 text-sm outline-none"
                >
                  <option value="All">Semua payment</option>
                  {(["Unpaid", "Partial", "Paid"] as PaymentStatus[]).map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>

              <Table>
                <TableInner>
                  <TableHead>
                    <TableRow>
                      <TableHeaderCell>Invoice</TableHeaderCell>
                      <TableHeaderCell>Customer</TableHeaderCell>
                      <TableHeaderCell>Status</TableHeaderCell>
                      <TableHeaderCell>Payment</TableHeaderCell>
                      <TableHeaderCell>Due Date</TableHeaderCell>
                      <TableHeaderCell>Total</TableHeaderCell>
                      <TableHeaderCell />
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {filteredOrders.map((order) => (
                      <TableRow key={order.id}>
                        <TableCell>
                          <div className="font-semibold">{order.invoiceNo}</div>
                          <div className="text-xs text-[var(--muted-foreground)]">{order.cashier}</div>
                        </TableCell>
                        <TableCell>
                          <div className="font-semibold">{order.customerName}</div>
                          <div className="text-xs text-[var(--muted-foreground)]">
                            {order.totalWeight ? `${order.totalWeight} kg` : "Satuan item"}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={orderVariant(order.status)}>{order.status}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={paymentVariant(order.paymentStatus)}>
                            {order.paymentStatus}
                          </Badge>
                        </TableCell>
                        <TableCell>{formatDate(order.dueDate)}</TableCell>
                        <TableCell>{formatCurrency(order.totalAmount)}</TableCell>
                        <TableCell className="text-right">
                          {order.id.startsWith("order-local-") ? (
                            <span className="inline-flex items-center gap-2 rounded-2xl border border-[var(--border)] px-3 py-2 text-sm font-medium text-[var(--muted-foreground)]">
                              Draft Lokal
                            </span>
                          ) : (
                            <Link
                              href={`/orders/${order.id}`}
                              className="inline-flex items-center gap-2 rounded-2xl border border-[var(--border)] px-3 py-2 text-sm font-medium text-[var(--foreground)] transition hover:border-[var(--primary)] hover:text-[var(--primary)]"
                            >
                              Detail
                              <ArrowUpRight className="size-4" />
                            </Link>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </TableInner>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
