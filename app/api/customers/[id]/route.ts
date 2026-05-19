import { NextRequest, NextResponse } from "next/server";
import { updateCustomer } from "@/lib/repository";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const body = await request.json();
  const customer = await updateCustomer(id, body);

  return NextResponse.json(customer);
}
