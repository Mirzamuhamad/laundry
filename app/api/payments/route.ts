import { NextRequest, NextResponse } from "next/server";
import { createPayment, getBootstrapData } from "@/lib/repository";

export async function GET() {
  const data = await getBootstrapData();
  return NextResponse.json({ source: data.source, payments: data.payments });
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const payment = await createPayment(body);

  return NextResponse.json(payment, { status: 201 });
}
