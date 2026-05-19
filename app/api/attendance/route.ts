import { NextRequest, NextResponse } from "next/server";
import { createAttendance, getBootstrapData } from "@/lib/repository";

export async function GET() {
  const data = await getBootstrapData();
  return NextResponse.json({
    source: data.source,
    attendanceRecords: data.attendanceRecords,
  });
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const attendance = await createAttendance(body);

  return NextResponse.json(attendance, { status: 201 });
}
