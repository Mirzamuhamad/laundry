# BlueClean Laundry Admin

Dashboard operasional laundry berbasis Next.js App Router, Tailwind CSS, dan komponen shadcn-style lokal. Frontend sudah tersambung ke API backend internal Next.js dengan fallback mock data jika SQL Server belum dikonfigurasi.

## Development

```bash
npm install
npm run dev
```

Aplikasi berjalan di `http://localhost:3000`.

## SQL Server Setup

1. Pastikan `.env` berisi `DATABASE_URL` SQL Server.
2. Default project ini memakai instance `DESKTOP-2K0QPMA\SQLEXPRESS01` dan database `BlueCleanLaundry`.
3. Generate Prisma Client.
4. Jalankan migrasi.
5. Seed data awal.

```bash
npm run db:generate
npm run db:migrate
npm run db:seed
```

Untuk SQL Server Express lama yang tidak cocok dengan query internal Prisma Client, gunakan migrasi raw SQL:

```bash
npm run db:migrate:sqlserver
npm run db:seed
```

Untuk server production atau staging yang sudah punya migration history:

```bash
npm run db:deploy
```

## Backend API

Endpoint utama:

- `GET /api/bootstrap`
- `GET /api/dashboard`
- `GET /api/reports/summary`
- `GET, POST /api/orders`
- `GET /api/orders/[id]`
- `GET, POST /api/payments`
- `GET, POST /api/expenses`
- `GET, POST /api/customers`
- `GET, POST /api/products`
- `GET, POST /api/users`
- `GET, POST /api/attendance`

Jika `DATABASE_URL` belum tersedia atau SQL Server tidak bisa dijangkau, API otomatis mengembalikan mock data lokal agar UI tetap bisa dipakai untuk demo.

## Verification

```bash
npm run lint
npm run build
```
