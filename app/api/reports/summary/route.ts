import { NextRequest, NextResponse } from "next/server";
import { getReportData } from "@/lib/repository";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const data = await getReportData(
    searchParams.get("startDate") ?? undefined,
    searchParams.get("endDate") ?? undefined,
  );

  return NextResponse.json(data);
}
