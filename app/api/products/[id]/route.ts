import { NextRequest, NextResponse } from "next/server";
import { updateProduct } from "@/lib/repository";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const body = await request.json();
  const product = await updateProduct(id, {
    ...body,
    price: Number(body.price),
  });

  return NextResponse.json(product);
}
