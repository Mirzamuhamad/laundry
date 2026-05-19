import { NextRequest, NextResponse } from "next/server";
import { addOrderPayment, getBootstrapData, updateOrderStatus } from "@/lib/repository";
import { type OrderStatus } from "@/lib/data";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const data = await getBootstrapData();
  const order = data.orders.find((item) => item.id === id || item.invoiceNo === id);

  if (!order) {
    return NextResponse.json({ message: "Order not found" }, { status: 404 });
  }

  return NextResponse.json({ source: data.source, order });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const body = await request.json();

  if (body.action === "payment") {
    const result = await addOrderPayment(id, {
      amount: Number(body.amount),
      method: body.method ?? "Cash",
      kind: body.kind ?? "Pelunasan",
      cashier: body.cashier ?? "Dewi Lestari",
      date: body.date ?? new Date().toISOString(),
    });

    if (!result) {
      return NextResponse.json({ message: "Order not found" }, { status: 404 });
    }

    return NextResponse.json(result);
  }

  if (body.action === "status") {
    const order = await updateOrderStatus(id, body.status as OrderStatus);

    if (!order) {
      return NextResponse.json({ message: "Order not found" }, { status: 404 });
    }

    return NextResponse.json({ order });
  }

  return NextResponse.json({ message: "Unsupported action" }, { status: 400 });
}
