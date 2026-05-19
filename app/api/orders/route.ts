import { NextRequest, NextResponse } from "next/server";
import { createOrder, getBootstrapData } from "@/lib/repository";

export async function GET() {
  const data = await getBootstrapData();
  return NextResponse.json({ source: data.source, orders: data.orders });
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const order = await createOrder(body);

  return NextResponse.json(order, { status: 201 });
}
