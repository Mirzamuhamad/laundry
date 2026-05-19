"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Droplets, ShieldCheck } from "lucide-react";
import { useRole } from "@/components/app-shell";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input } from "@/components/ui-kit";
import { type UserRole } from "@/lib/data";

export default function LoginPage() {
  const router = useRouter();
  const { role, setRole } = useRole();
  const [username, setUsername] = useState("admin.blueclean");
  const [password, setPassword] = useState("blueclean123");

  function handleLogin() {
    if (!username.trim() || !password.trim()) {
      return;
    }

    router.push("/dashboard");
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10 sm:px-6">
      <div className="grid w-full max-w-6xl gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        <Card className="overflow-hidden">
          <CardContent className="h-full p-0">
            <div className="grid h-full gap-8 bg-[linear-gradient(180deg,#1f67d2,#0f4fa8)] p-8 text-white lg:p-10">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full bg-white/14 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em]">
                  <Droplets className="size-3.5" />
                  BlueClean Laundry
                </div>
                <h1 className="mt-6 max-w-xl text-4xl font-semibold leading-tight">
                  Login ke dashboard operasional laundry yang lebih sederhana dan siap dipakai.
                </h1>
                <p className="mt-4 max-w-xl text-sm leading-7 text-blue-100">
                  Halaman ini masih frontend-only. Role yang dipilih di sini akan langsung dipakai untuk menyesuaikan menu dan tampilan dashboard.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-[24px] bg-white/12 p-5">
                  <div className="text-sm text-blue-100">Role aktif</div>
                  <div className="mt-2 text-2xl font-semibold">{role}</div>
                </div>
                <div className="rounded-[24px] bg-white/12 p-5">
                  <div className="flex items-center gap-2 text-sm text-blue-100">
                    <ShieldCheck className="size-4" />
                    Frontend-only mode
                  </div>
                  <div className="mt-2 text-2xl font-semibold">No backend auth</div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Sign In</CardTitle>
            <CardDescription>Gunakan mock credential dan pilih role tampilan yang ingin dipakai.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="Username"
            />
            <Input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Password"
            />
            <select
              value={role}
              onChange={(event) => setRole(event.target.value as UserRole)}
              className="h-11 w-full rounded-2xl border border-[var(--border)] bg-white/90 px-4 text-sm text-[var(--foreground)] outline-none"
            >
              {(["Admin", "Kasir", "Owner", "Karyawan"] as UserRole[]).map((option) => (
                <option key={option} value={option}>
                  Masuk sebagai {option}
                </option>
              ))}
            </select>
            <Button className="w-full" onClick={handleLogin}>
              Masuk ke Dashboard
            </Button>
            <div className="rounded-[22px] border border-[var(--border)] bg-[var(--muted)] px-4 py-3 text-sm text-[var(--muted-foreground)]">
              Mock login: `admin.blueclean` / `blueclean123`
            </div>
            <Link
              href="/dashboard"
              className="block text-center text-sm font-medium text-[var(--primary)]"
            >
              Lewati login dan buka dashboard
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
