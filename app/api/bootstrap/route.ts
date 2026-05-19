import { NextResponse } from "next/server";
import { getBootstrapData } from "@/lib/repository";

export async function GET() {
  const data = await getBootstrapData();
  return NextResponse.json(data);
}
