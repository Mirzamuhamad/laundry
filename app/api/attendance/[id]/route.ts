import { NextRequest, NextResponse } from "next/server";
import { updateAttendanceClockOut } from "@/lib/repository";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const body = await request.json();
  const attendance = await updateAttendanceClockOut(
    id,
    body.clockOut ?? new Date().toISOString(),
    body.photoLabel ?? "Foto clock out",
  );

  return NextResponse.json(attendance);
}
