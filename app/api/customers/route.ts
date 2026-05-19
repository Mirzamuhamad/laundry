import { NextRequest, NextResponse } from "next/server";
import { createCustomer, getBootstrapData } from "@/lib/repository";

export async function GET() {
  const data = await getBootstrapData();
  return NextResponse.json({ source: data.source, customers: data.customers });
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const customer = await createCustomer(body);

  return NextResponse.json(customer, { status: 201 });
}
