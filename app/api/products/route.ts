import { NextRequest, NextResponse } from "next/server";
import { createProduct, getBootstrapData } from "@/lib/repository";

export async function GET() {
  const data = await getBootstrapData();
  return NextResponse.json({ source: data.source, products: data.products });
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const product = await createProduct(body);

  return NextResponse.json(product, { status: 201 });
}
