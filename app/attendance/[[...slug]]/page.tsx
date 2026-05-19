"use client";

import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Camera, Clock3, MapPin, Video, X } from "lucide-react";
import { type AppUser, type AttendanceRecord, type UserRole } from "@/lib/data";
import { useBootstrapData } from "@/lib/client-data";
import { formatDate, formatTime } from "@/lib/utils";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableInner,
  TableRow,
} from "@/components/ui-kit";

type PhotoProof = {
  label: string;
  previewUrl: string;
  capturedAt: string;
};

function getJakartaDateKey(value = new Date()) {
  return value.toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
}

function getRecordDateKey(value: string) {
  return getJakartaDateKey(new Date(value));
}

function AttendanceHome({ initialRecords }: { initialRecords: AttendanceRecord[] }) {
  const [localRecords, setLocalRecords] = useState<AttendanceRecord[]>([]);
  const [updatedRecords, setUpdatedRecords] = useState<Record<string, AttendanceRecord>>({});
  const [photoTarget, setPhotoTarget] = useState<"clockIn" | "clockOut">("clockIn");
  const [clockInPhoto, setClockInPhoto] = useState<PhotoProof | null>(null);
  const [clockOutPhoto, setClockOutPhoto] = useState<PhotoProof | null>(null);
  const [isSavingAttendance, setIsSavingAttendance] = useState(false);
  const [activeCamera, setActiveCamera] = useState<"clockIn" | "clockOut" | null>(null);
  const [cameraError, setCameraError] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const todayKey = getJakartaDateKey();
  const records = [...localRecords, ...initialRecords].map(
    (record) => updatedRecords[record.id] ?? record,
  );
  const todayRecord = records.find(
    (item) => item.userId === "user-4" && getRecordDateKey(item.date) === todayKey,
  );

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  async function openCamera(target: "clockIn" | "clockOut") {
    setPhotoTarget(target);
    setActiveCamera(target);
    setCameraError("");
    streamRef.current?.getTracks().forEach((track) => track.stop());

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
    } catch {
      setCameraError("Kamera tidak bisa dibuka. Pastikan izin kamera di browser sudah aktif.");
    }
  }

  function closeCamera() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setActiveCamera(null);
  }

  async function captureCameraPhoto() {
    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (!video || !canvas) {
      return;
    }

    canvas.width = video.videoWidth || 960;
    canvas.height = video.videoHeight || 720;
    const context = canvas.getContext("2d");
    context?.drawImage(video, 0, 0, canvas.width, canvas.height);

    const capturedAt = new Date().toISOString();
    const photo = {
      label: `${photoTarget === "clockIn" ? "Clock in" : "Clock out"} - ${formatTime(capturedAt)}`,
      previewUrl: canvas.toDataURL("image/jpeg", 0.82),
      capturedAt,
    };

    if (photoTarget === "clockIn") {
      setClockInPhoto(photo);
      await saveClockIn(photo);
    } else {
      setClockOutPhoto(photo);
      await saveClockOut(photo);
    }

    closeCamera();
  }

  async function saveClockIn(photo: PhotoProof) {
    setIsSavingAttendance(true);
    const payload = {
      userId: "user-4",
      employeeName: "Bagus Pradana",
      role: "Karyawan" as const,
      date: `${todayKey}T00:00:00+07:00`,
      clockIn: new Date().toISOString(),
      photoLabel: photo.label,
      status: "On Time" as const,
      location: "Outlet BlueClean Cempaka",
    };
    const attendance = await fetch("/api/attendance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error("Failed to create attendance");
        }

        return response.json() as Promise<AttendanceRecord>;
      })
      .catch(() => ({
        id: `att-local-${Date.now()}`,
        ...payload,
      }));

    setLocalRecords((current) => [attendance, ...current]);
    setClockInPhoto(null);
    setIsSavingAttendance(false);
  }

  async function saveClockOut(photo: PhotoProof) {
    if (!todayRecord) {
      return;
    }

    setIsSavingAttendance(true);
    const payload = {
      clockOut: new Date().toISOString(),
      photoLabel: photo.label,
    };
    const attendance = await fetch(`/api/attendance/${todayRecord.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error("Failed to clock out");
        }

        return response.json() as Promise<AttendanceRecord>;
      })
      .catch(() => ({
        ...todayRecord,
        ...payload,
        status: "Completed" as const,
      }));

    setUpdatedRecords((current) => ({ ...current, [todayRecord.id]: attendance }));
    setLocalRecords((current) =>
      current.map((record) => (record.id === todayRecord.id ? attendance : record)),
    );
    setClockOutPhoto(null);
    setIsSavingAttendance(false);
  }

  return (
    <div className="space-y-6">
      <section className="grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
        <Card>
          <CardHeader>
            <CardTitle>Absensi Kamera</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 lg:grid-cols-[1fr_0.9fr]">
            <div className="rounded-[24px] bg-[linear-gradient(180deg,#eff6ff,#dbeafe)] p-4">
              <canvas ref={canvasRef} className="hidden" />
              <div className="flex items-center gap-3">
                <div className="flex size-12 items-center justify-center rounded-[18px] bg-white/80 text-[var(--primary)]">
                  <Camera className="size-5" />
                </div>
                <div>
                  <div className="text-xl font-semibold">Bagus Pradana</div>
                  <div className="text-sm text-[var(--muted-foreground)]">Outlet BlueClean Cempaka</div>
                </div>
              </div>

              <div className="mt-4 overflow-hidden rounded-[22px] border border-white/80 bg-slate-900">
                {activeCamera ? (
                  <video ref={videoRef} className="aspect-video w-full object-cover" playsInline muted />
                ) : (
                  <div className="flex aspect-video flex-col items-center justify-center gap-2 bg-[linear-gradient(180deg,#f8fbff,#e8f3ff)] text-center">
                    <Video className="size-8 text-[var(--primary)]" />
                    <div className="text-sm font-semibold text-[var(--foreground)]">Kamera siap digunakan</div>
                    <div className="text-xs text-[var(--muted-foreground)]">Buka kamera lalu capture foto absensi.</div>
                  </div>
                )}
              </div>

              {cameraError ? (
                <div className="mt-3 rounded-[16px] border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-700">
                  {cameraError}
                </div>
              ) : null}

              <div className="mt-4 flex flex-wrap gap-3">
                {activeCamera ? (
                  <>
                    <Button onClick={captureCameraPhoto} disabled={isSavingAttendance}>
                      <Camera className="size-4" />
                      {isSavingAttendance ? "Menyimpan..." : `Capture ${photoTarget === "clockIn" ? "Clock In" : "Clock Out"}`}
                    </Button>
                    <Button variant="outline" onClick={closeCamera}>
                      <X className="size-4" />
                      Tutup Kamera
                    </Button>
                  </>
                ) : (
                  <>
                    <Button onClick={() => openCamera("clockIn")} disabled={Boolean(todayRecord)}>
                      <Video className="size-4" />
                      Clock In
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => openCamera("clockOut")}
                      disabled={!todayRecord || Boolean(todayRecord.clockOut)}
                    >
                      <Video className="size-4" />
                      Clock Out
                    </Button>
                  </>
                )}
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => openCamera("clockIn")}
                  disabled={Boolean(todayRecord)}
                  className="rounded-[18px] border border-[var(--border)] bg-white/85 p-3 text-left transition hover:border-[var(--primary)] disabled:opacity-50"
                >
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <Camera className="size-4 text-[var(--primary)]" />
                    Foto Clock In
                  </div>
                  <div className="mt-2 h-24 overflow-hidden rounded-[16px] bg-[var(--muted)]">
                    {clockInPhoto ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={clockInPhoto.previewUrl} alt={clockInPhoto.label} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs text-[var(--muted-foreground)]">
                        Belum ada foto
                      </div>
                    )}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => openCamera("clockOut")}
                  disabled={!todayRecord || Boolean(todayRecord.clockOut)}
                  className="rounded-[18px] border border-[var(--border)] bg-white/85 p-3 text-left transition hover:border-[var(--primary)] disabled:opacity-50"
                >
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <Camera className="size-4 text-[var(--primary)]" />
                    Foto Clock Out
                  </div>
                  <div className="mt-2 h-24 overflow-hidden rounded-[16px] bg-[var(--muted)]">
                    {clockOutPhoto ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={clockOutPhoto.previewUrl} alt={clockOutPhoto.label} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs text-[var(--muted-foreground)]">
                        Belum ada foto
                      </div>
                    )}
                  </div>
                </button>
              </div>
            </div>

            <div className="space-y-3">
              <div className="rounded-[24px] border border-[var(--border)] bg-white/85 p-4">
                <div className="text-sm text-[var(--muted-foreground)]">Clock In Hari Ini</div>
                <div className="mt-2 text-2xl font-semibold">{formatTime(todayRecord?.clockIn)}</div>
              </div>
              <div className="rounded-[24px] border border-[var(--border)] bg-white/85 p-4">
                <div className="text-sm text-[var(--muted-foreground)]">Clock Out Hari Ini</div>
                <div className="mt-2 text-2xl font-semibold">{formatTime(todayRecord?.clockOut)}</div>
              </div>
              <div className="rounded-[24px] border border-[var(--border)] bg-white/85 p-4">
                <div className="text-sm text-[var(--muted-foreground)]">Status</div>
                <div className="mt-2">
                  <Badge variant={todayRecord?.status === "Completed" ? "green" : todayRecord?.status === "Late" ? "amber" : "blue"}>
                    {todayRecord?.status ?? "Belum absen"}
                  </Badge>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Foto Placeholder</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="rounded-[28px] border border-dashed border-[var(--border)] bg-[linear-gradient(180deg,#fbfdff,#eef6ff)] p-6">
              <div className="flex h-[260px] items-end justify-between rounded-[24px] bg-[radial-gradient(circle_at_top_left,#9ed0ff,transparent_36%),linear-gradient(180deg,#dcecff,#f8fbff)] p-5">
                <div className="max-w-[220px] rounded-[20px] bg-white/85 p-4 text-sm leading-7 text-[var(--muted-foreground)] shadow-[0_18px_40px_rgba(38,84,158,0.12)]">
                  {todayRecord?.photoLabel ?? clockInPhoto?.label ?? clockOutPhoto?.label ?? "Belum ada foto absensi hari ini."}
                </div>
                <div className="space-y-2 rounded-[20px] bg-[#0e4ea8] px-4 py-3 text-right text-sm text-white">
                  <div className="font-semibold">BlueClean Front Desk</div>
                  <div className="flex items-center justify-end gap-2 text-blue-100">
                    <MapPin className="size-4" />
                    Outlet Cempaka
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Roster Hari Ini</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableInner>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Nama</TableHeaderCell>
                  <TableHeaderCell>Role</TableHeaderCell>
                  <TableHeaderCell>Clock In</TableHeaderCell>
                  <TableHeaderCell>Clock Out</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Lokasi</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {records
                  .filter((item) => getRecordDateKey(item.date) === todayKey)
                  .map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-semibold">{item.employeeName}</TableCell>
                      <TableCell>{item.role}</TableCell>
                      <TableCell>{formatTime(item.clockIn)}</TableCell>
                      <TableCell>{formatTime(item.clockOut)}</TableCell>
                      <TableCell>
                        <Badge variant={item.status === "Completed" ? "green" : item.status === "Late" ? "amber" : "blue"}>
                          {item.status}
                        </Badge>
                      </TableCell>
                      <TableCell>{item.location}</TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </TableInner>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

function AttendanceHistory({
  initialRecords,
  initialUsers,
}: {
  initialRecords: AttendanceRecord[];
  initialUsers: AppUser[];
}) {
  const [roleFilter, setRoleFilter] = useState<UserRole | "All">("All");

  const filteredRecords = initialRecords.filter(
    (item) => roleFilter === "All" || item.role === roleFilter,
  );

  return (
    <div className="space-y-6">
      <section className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="p-6">
            <div className="text-sm text-[var(--muted-foreground)]">Total Record</div>
            <div className="mt-2 text-3xl font-semibold">{initialRecords.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="text-sm text-[var(--muted-foreground)]">Karyawan Aktif</div>
            <div className="mt-2 text-3xl font-semibold">
              {initialUsers.filter((user) => user.status === "Active").length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="text-sm text-[var(--muted-foreground)]">Hari Ini</div>
            <div className="mt-2 flex items-center gap-2 text-3xl font-semibold">
              <Clock3 className="size-6 text-[var(--primary)]" />
              17 Apr
            </div>
          </CardContent>
        </Card>
      </section>

      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-4">
          <CardTitle>Attendance History</CardTitle>
          <select
            value={roleFilter}
            onChange={(event) => setRoleFilter(event.target.value as UserRole | "All")}
            className="h-11 rounded-2xl border border-[var(--border)] bg-white px-4 text-sm outline-none"
          >
            <option value="All">Semua role</option>
            <option value="Admin">Admin</option>
            <option value="Kasir">Kasir</option>
            <option value="Owner">Owner</option>
            <option value="Karyawan">Karyawan</option>
          </select>
        </CardHeader>
        <CardContent>
          <Table>
            <TableInner>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Nama</TableHeaderCell>
                  <TableHeaderCell>Tanggal</TableHeaderCell>
                  <TableHeaderCell>Clock In</TableHeaderCell>
                  <TableHeaderCell>Clock Out</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Foto</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredRecords.map((record) => (
                  <TableRow key={record.id}>
                    <TableCell className="font-semibold">{record.employeeName}</TableCell>
                    <TableCell>{formatDate(record.date)}</TableCell>
                    <TableCell>{formatTime(record.clockIn)}</TableCell>
                    <TableCell>{formatTime(record.clockOut)}</TableCell>
                    <TableCell>
                      <Badge variant={record.status === "Completed" ? "green" : record.status === "Late" ? "amber" : "blue"}>
                        {record.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="flex size-12 items-center justify-center rounded-[16px] bg-[linear-gradient(180deg,#e7f2ff,#cfe6ff)] text-[var(--primary)]">
                          <Camera className="size-5" />
                        </div>
                        <div className="max-w-[220px] text-sm text-[var(--muted-foreground)]">
                          {record.photoLabel}
                        </div>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </TableInner>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

export default function AttendancePage() {
  const params = useParams<{ slug?: string[] }>();
  const { data } = useBootstrapData();
  const slug = params.slug ?? [];

  if (slug[0] === "history") {
    return <AttendanceHistory initialRecords={data.attendanceRecords} initialUsers={data.users} />;
  }

  return <AttendanceHome initialRecords={data.attendanceRecords} />;
}
