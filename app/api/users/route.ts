import { NextRequest, NextResponse } from "next/server";
import { createUser, getBootstrapData } from "@/lib/repository";

export async function GET() {
  const data = await getBootstrapData();
  return NextResponse.json({ source: data.source, users: data.users });
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const user = await createUser(body);

  return NextResponse.json(user, { status: 201 });
}
