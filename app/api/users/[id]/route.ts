import { NextRequest, NextResponse } from "next/server";
import { updateUser } from "@/lib/repository";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const body = await request.json();
  const user = await updateUser(id, body);

  return NextResponse.json(user);
}
