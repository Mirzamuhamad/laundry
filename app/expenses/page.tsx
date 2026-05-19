"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { type ExpenseRecord } from "@/lib/data";
import { useBootstrapData } from "@/lib/client-data";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Input,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableInner,
  TableRow,
  Textarea,
} from "@/components/ui-kit";

const categories = ["Listrik", "Air", "Gaji", "Sabun", "Maintenance"] as const;

export default function ExpensesPage() {
  const { data } = useBootstrapData();
  const [localItems, setLocalItems] = useState<ExpenseRecord[]>([]);
  const [draft, setDraft] = useState({
    category: "Listrik",
    amount: "0",
    date: "2026-04-17",
    note: "",
    createdBy: "Dewi Lestari",
  });

  const items = [...localItems, ...data.expenses];
  const totalExpense = items.reduce((total, item) => total + item.amount, 0);

  async function handleCreateExpense() {
    const payload = {
      category: draft.category as ExpenseRecord["category"],
      amount: Number(draft.amount),
      date: `${draft.date}T09:00:00+07:00`,
      note: draft.note || "Tanpa catatan",
      createdBy: draft.createdBy,
    };
    const expense = await fetch("/api/expenses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error("Failed to create expense");
        }

        return response.json() as Promise<ExpenseRecord>;
      })
      .catch(() => ({
        id: `exp-local-${Date.now()}`,
        ...payload,
      }));

    setLocalItems((current) => [expense, ...current]);
  }

  return (
    <div className="space-y-6">
      <section className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="p-6">
            <div className="text-sm text-[var(--muted-foreground)]">Total Expense</div>
            <div className="mt-2 text-3xl font-semibold">{formatCurrency(totalExpense)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="text-sm text-[var(--muted-foreground)]">Kategori Terbanyak</div>
            <div className="mt-2 text-3xl font-semibold">Gaji</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="text-sm text-[var(--muted-foreground)]">Transaksi Expense</div>
            <div className="mt-2 text-3xl font-semibold">{items.length}</div>
          </CardContent>
        </Card>
      </section>

      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-4">
          <CardTitle>Expense</CardTitle>
          <Dialog>
            <DialogTrigger asChild>
              <Button>
                <Plus className="size-4" />
                Add Expense
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Tambah Expense Baru</DialogTitle>
              </DialogHeader>
              <div className="grid gap-4">
                <select
                  value={draft.category}
                  onChange={(event) => setDraft((current) => ({ ...current, category: event.target.value }))}
                  className="h-11 rounded-2xl border border-[var(--border)] bg-white px-4 text-sm outline-none"
                >
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
                <Input
                  type="number"
                  value={draft.amount}
                  onChange={(event) => setDraft((current) => ({ ...current, amount: event.target.value }))}
                  placeholder="Nominal"
                />
                <Input
                  type="date"
                  value={draft.date}
                  onChange={(event) => setDraft((current) => ({ ...current, date: event.target.value }))}
                />
                <Input
                  value={draft.createdBy}
                  onChange={(event) => setDraft((current) => ({ ...current, createdBy: event.target.value }))}
                  placeholder="Dibuat oleh"
                />
                <Textarea
                  value={draft.note}
                  onChange={(event) => setDraft((current) => ({ ...current, note: event.target.value }))}
                  placeholder="Catatan pengeluaran"
                />
                <Button
                  onClick={handleCreateExpense}
                >
                  Simpan Expense
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </CardHeader>
        <CardContent>
          <Table>
            <TableInner>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Kategori</TableHeaderCell>
                  <TableHeaderCell>Tanggal</TableHeaderCell>
                  <TableHeaderCell>Catatan</TableHeaderCell>
                  <TableHeaderCell>Dibuat Oleh</TableHeaderCell>
                  <TableHeaderCell>Nominal</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-semibold">{item.category}</TableCell>
                    <TableCell>{formatDate(item.date)}</TableCell>
                    <TableCell>{item.note}</TableCell>
                    <TableCell>{item.createdBy}</TableCell>
                    <TableCell>{formatCurrency(item.amount)}</TableCell>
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
