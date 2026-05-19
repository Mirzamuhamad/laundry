import { NextRequest, NextResponse } from "next/server";
import { createExpense, getBootstrapData } from "@/lib/repository";

export async function GET() {
  const data = await getBootstrapData();
  return NextResponse.json({ source: data.source, expenses: data.expenses });
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const expense = await createExpense(body);

  return NextResponse.json(expense, { status: 201 });
}
