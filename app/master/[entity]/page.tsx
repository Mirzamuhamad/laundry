"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import { Pencil, Plus } from "lucide-react";
import {
  type AppUser,
  type Customer,
  type Product,
} from "@/lib/data";
import { useBootstrapData } from "@/lib/client-data";
import { formatCurrency } from "@/lib/utils";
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
} from "@/components/ui-kit";

function CustomersManager({ initialRecords }: { initialRecords: Customer[] }) {
  const [localRecords, setLocalRecords] = useState<Customer[]>([]);
  const [editedRecords, setEditedRecords] = useState<Record<string, Customer>>({});
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [draft, setDraft] = useState({ name: "", phone: "", address: "", tag: "Regular" });
  const records = [...localRecords, ...initialRecords].map((record) => editedRecords[record.id] ?? record);

  async function handleCreateCustomer() {
    const payload = {
      name: draft.name,
      phone: draft.phone,
      address: draft.address,
      tag: draft.tag,
    };
    const customer = await fetch("/api/customers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error("Failed to create customer");
        }

        return response.json() as Promise<Customer>;
      })
      .catch(() => ({ id: `cust-local-${Date.now()}`, ...payload }));

    setLocalRecords((current) => [customer, ...current]);
  }

  async function handleUpdateCustomer() {
    if (!editingCustomer) return;

    const customer = await fetch(`/api/customers/${editingCustomer.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: editingCustomer.name,
        phone: editingCustomer.phone,
        address: editingCustomer.address,
        tag: editingCustomer.tag,
      }),
    })
      .then((response) => response.json() as Promise<Customer>)
      .catch(() => editingCustomer);

    setEditedRecords((current) => ({ ...current, [customer.id]: customer }));
    setLocalRecords((current) => current.map((item) => (item.id === customer.id ? customer : item)));
    setEditingCustomer(null);
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <CardTitle>Customer</CardTitle>
        <Dialog>
          <DialogTrigger asChild>
            <Button>
              <Plus className="size-4" />
              Add Customer
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Tambah Customer</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4">
              <Input value={draft.name} onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))} placeholder="Nama customer" />
              <Input value={draft.phone} onChange={(event) => setDraft((current) => ({ ...current, phone: event.target.value }))} placeholder="Nomor telepon" />
              <Input value={draft.address} onChange={(event) => setDraft((current) => ({ ...current, address: event.target.value }))} placeholder="Alamat" />
              <Input value={draft.tag} onChange={(event) => setDraft((current) => ({ ...current, tag: event.target.value }))} placeholder="Tag" />
              <Button
                onClick={handleCreateCustomer}
              >
                Simpan Customer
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
                <TableHeaderCell>Nama</TableHeaderCell>
                <TableHeaderCell>Phone</TableHeaderCell>
                <TableHeaderCell>Alamat</TableHeaderCell>
                <TableHeaderCell>Tag</TableHeaderCell>
                <TableHeaderCell />
              </TableRow>
            </TableHead>
            <TableBody>
              {records.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-semibold">{item.name}</TableCell>
                  <TableCell>{item.phone}</TableCell>
                  <TableCell>{item.address}</TableCell>
                  <TableCell>{item.tag}</TableCell>
                  <TableCell className="text-right">
                    <Button size="sm" variant="outline" onClick={() => setEditingCustomer(item)}>
                      <Pencil className="size-3.5" />
                      Edit
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </TableInner>
        </Table>
      </CardContent>
      <Dialog open={Boolean(editingCustomer)} onOpenChange={(open) => !open && setEditingCustomer(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Customer</DialogTitle>
          </DialogHeader>
          {editingCustomer ? (
            <div className="grid gap-4">
              <Input value={editingCustomer.name} onChange={(event) => setEditingCustomer((current) => current ? { ...current, name: event.target.value } : current)} placeholder="Nama customer" />
              <Input value={editingCustomer.phone} onChange={(event) => setEditingCustomer((current) => current ? { ...current, phone: event.target.value } : current)} placeholder="Nomor telepon" />
              <Input value={editingCustomer.address} onChange={(event) => setEditingCustomer((current) => current ? { ...current, address: event.target.value } : current)} placeholder="Alamat" />
              <Input value={editingCustomer.tag} onChange={(event) => setEditingCustomer((current) => current ? { ...current, tag: event.target.value } : current)} placeholder="Tag" />
              <Button onClick={handleUpdateCustomer}>Simpan Perubahan</Button>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function ProductsManager({ initialRecords }: { initialRecords: Product[] }) {
  const [localRecords, setLocalRecords] = useState<Product[]>([]);
  const [editedRecords, setEditedRecords] = useState<Record<string, Product>>({});
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [draft, setDraft] = useState({
    name: "",
    type: "Kiloan",
    price: "0",
    unitLabel: "/kg",
    turnaround: "24 jam",
  });

  const records = [...localRecords, ...initialRecords].map((record) => editedRecords[record.id] ?? record);

  async function handleCreateProduct() {
    const payload = {
      name: draft.name,
      type: draft.type as Product["type"],
      price: Number(draft.price),
      unitLabel: draft.unitLabel,
      turnaround: draft.turnaround,
      imageUrl: "/images/laundry-kiloan.svg",
    };
    const product = await fetch("/api/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error("Failed to create product");
        }

        return response.json() as Promise<Product>;
      })
      .catch(() => ({ id: `prod-local-${Date.now()}`, ...payload }));

    setLocalRecords((current) => [product, ...current]);
  }

  async function handleUpdateProduct() {
    if (!editingProduct) return;

    const product = await fetch(`/api/products/${editingProduct.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editingProduct),
    })
      .then((response) => response.json() as Promise<Product>)
      .catch(() => editingProduct);

    setEditedRecords((current) => ({ ...current, [product.id]: product }));
    setLocalRecords((current) => current.map((item) => (item.id === product.id ? product : item)));
    setEditingProduct(null);
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <CardTitle>Product</CardTitle>
        <Dialog>
          <DialogTrigger asChild>
            <Button>
              <Plus className="size-4" />
              Add Product
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Tambah Product</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4">
              <Input value={draft.name} onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))} placeholder="Nama layanan" />
              <select
                value={draft.type}
                onChange={(event) => setDraft((current) => ({ ...current, type: event.target.value }))}
                className="h-11 rounded-2xl border border-[var(--border)] bg-white px-4 text-sm outline-none"
              >
                <option value="Kiloan">Kiloan</option>
                <option value="Satuan">Satuan</option>
              </select>
              <Input type="number" value={draft.price} onChange={(event) => setDraft((current) => ({ ...current, price: event.target.value }))} placeholder="Harga" />
              <Input value={draft.unitLabel} onChange={(event) => setDraft((current) => ({ ...current, unitLabel: event.target.value }))} placeholder="Unit label" />
              <Input value={draft.turnaround} onChange={(event) => setDraft((current) => ({ ...current, turnaround: event.target.value }))} placeholder="Turnaround" />
              <Button
                onClick={handleCreateProduct}
              >
                Simpan Product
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
                <TableHeaderCell>Layanan</TableHeaderCell>
                <TableHeaderCell>Tipe</TableHeaderCell>
                <TableHeaderCell>Harga</TableHeaderCell>
                <TableHeaderCell>Unit</TableHeaderCell>
                <TableHeaderCell>Turnaround</TableHeaderCell>
                <TableHeaderCell />
              </TableRow>
            </TableHead>
            <TableBody>
              {records.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-semibold">{item.name}</TableCell>
                  <TableCell>{item.type}</TableCell>
                  <TableCell>{formatCurrency(item.price)}</TableCell>
                  <TableCell>{item.unitLabel}</TableCell>
                  <TableCell>{item.turnaround}</TableCell>
                  <TableCell className="text-right">
                    <Button size="sm" variant="outline" onClick={() => setEditingProduct(item)}>
                      <Pencil className="size-3.5" />
                      Edit
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </TableInner>
        </Table>
      </CardContent>
      <Dialog open={Boolean(editingProduct)} onOpenChange={(open) => !open && setEditingProduct(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Product</DialogTitle>
          </DialogHeader>
          {editingProduct ? (
            <div className="grid gap-4">
              <Input value={editingProduct.name} onChange={(event) => setEditingProduct((current) => current ? { ...current, name: event.target.value } : current)} placeholder="Nama layanan" />
              <select
                value={editingProduct.type}
                onChange={(event) => setEditingProduct((current) => current ? { ...current, type: event.target.value as Product["type"] } : current)}
                className="h-11 rounded-2xl border border-[var(--border)] bg-white px-4 text-sm outline-none"
              >
                <option value="Kiloan">Kiloan</option>
                <option value="Satuan">Satuan</option>
              </select>
              <Input type="number" value={String(editingProduct.price)} onChange={(event) => setEditingProduct((current) => current ? { ...current, price: Number(event.target.value) } : current)} placeholder="Harga" />
              <Input value={editingProduct.unitLabel} onChange={(event) => setEditingProduct((current) => current ? { ...current, unitLabel: event.target.value } : current)} placeholder="Unit label" />
              <Input value={editingProduct.turnaround} onChange={(event) => setEditingProduct((current) => current ? { ...current, turnaround: event.target.value } : current)} placeholder="Turnaround" />
              <Button onClick={handleUpdateProduct}>Simpan Perubahan</Button>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function UsersManager({ initialRecords }: { initialRecords: AppUser[] }) {
  const [localRecords, setLocalRecords] = useState<AppUser[]>([]);
  const [editedRecords, setEditedRecords] = useState<Record<string, AppUser>>({});
  const [editingUser, setEditingUser] = useState<AppUser | null>(null);
  const [draft, setDraft] = useState({
    username: "",
    name: "",
    role: "Kasir",
    shift: "09:00 - 18:00",
    status: "Active",
  });

  const records = [...localRecords, ...initialRecords].map((record) => editedRecords[record.id] ?? record);

  async function handleCreateUser() {
    const payload = {
      username: draft.username,
      name: draft.name,
      role: draft.role as AppUser["role"],
      shift: draft.shift,
      status: draft.status as AppUser["status"],
    };
    const user = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error("Failed to create user");
        }

        return response.json() as Promise<AppUser>;
      })
      .catch(() => ({ id: `user-local-${Date.now()}`, ...payload }));

    setLocalRecords((current) => [user, ...current]);
  }

  async function handleUpdateUser() {
    if (!editingUser) return;

    const user = await fetch(`/api/users/${editingUser.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editingUser),
    })
      .then((response) => response.json() as Promise<AppUser>)
      .catch(() => editingUser);

    setEditedRecords((current) => ({ ...current, [user.id]: user }));
    setLocalRecords((current) => current.map((item) => (item.id === user.id ? user : item)));
    setEditingUser(null);
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <CardTitle>User</CardTitle>
        <Dialog>
          <DialogTrigger asChild>
            <Button>
              <Plus className="size-4" />
              Add User
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Tambah User</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4">
              <Input value={draft.username} onChange={(event) => setDraft((current) => ({ ...current, username: event.target.value }))} placeholder="Username" />
              <Input value={draft.name} onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))} placeholder="Nama lengkap" />
              <select
                value={draft.role}
                onChange={(event) => setDraft((current) => ({ ...current, role: event.target.value }))}
                className="h-11 rounded-2xl border border-[var(--border)] bg-white px-4 text-sm outline-none"
              >
                <option value="Admin">Admin</option>
                <option value="Kasir">Kasir</option>
                <option value="Owner">Owner</option>
                <option value="Karyawan">Karyawan</option>
              </select>
              <Input value={draft.shift} onChange={(event) => setDraft((current) => ({ ...current, shift: event.target.value }))} placeholder="Shift" />
              <select
                value={draft.status}
                onChange={(event) => setDraft((current) => ({ ...current, status: event.target.value }))}
                className="h-11 rounded-2xl border border-[var(--border)] bg-white px-4 text-sm outline-none"
              >
                <option value="Active">Active</option>
                <option value="Break">Break</option>
                <option value="Off">Off</option>
              </select>
              <Button
                onClick={handleCreateUser}
              >
                Simpan User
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
                <TableHeaderCell>Username</TableHeaderCell>
                <TableHeaderCell>Nama</TableHeaderCell>
                <TableHeaderCell>Role</TableHeaderCell>
                <TableHeaderCell>Shift</TableHeaderCell>
                <TableHeaderCell>Status</TableHeaderCell>
                <TableHeaderCell />
              </TableRow>
            </TableHead>
            <TableBody>
              {records.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-semibold">{item.username}</TableCell>
                  <TableCell>{item.name}</TableCell>
                  <TableCell>{item.role}</TableCell>
                  <TableCell>{item.shift}</TableCell>
                  <TableCell>{item.status}</TableCell>
                  <TableCell className="text-right">
                    <Button size="sm" variant="outline" onClick={() => setEditingUser(item)}>
                      <Pencil className="size-3.5" />
                      Edit
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </TableInner>
        </Table>
      </CardContent>
      <Dialog open={Boolean(editingUser)} onOpenChange={(open) => !open && setEditingUser(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit User</DialogTitle>
          </DialogHeader>
          {editingUser ? (
            <div className="grid gap-4">
              <Input value={editingUser.username} onChange={(event) => setEditingUser((current) => current ? { ...current, username: event.target.value } : current)} placeholder="Username" />
              <Input value={editingUser.name} onChange={(event) => setEditingUser((current) => current ? { ...current, name: event.target.value } : current)} placeholder="Nama lengkap" />
              <select
                value={editingUser.role}
                onChange={(event) => setEditingUser((current) => current ? { ...current, role: event.target.value as AppUser["role"] } : current)}
                className="h-11 rounded-2xl border border-[var(--border)] bg-white px-4 text-sm outline-none"
              >
                <option value="Admin">Admin</option>
                <option value="Kasir">Kasir</option>
                <option value="Owner">Owner</option>
                <option value="Karyawan">Karyawan</option>
              </select>
              <Input value={editingUser.shift} onChange={(event) => setEditingUser((current) => current ? { ...current, shift: event.target.value } : current)} placeholder="Shift" />
              <select
                value={editingUser.status}
                onChange={(event) => setEditingUser((current) => current ? { ...current, status: event.target.value as AppUser["status"] } : current)}
                className="h-11 rounded-2xl border border-[var(--border)] bg-white px-4 text-sm outline-none"
              >
                <option value="Active">Active</option>
                <option value="Break">Break</option>
                <option value="Off">Off</option>
              </select>
              <Button onClick={handleUpdateUser}>Simpan Perubahan</Button>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </Card>
  );
}

export default function MasterEntityPage() {
  const params = useParams<{ entity: string }>();
  const { data } = useBootstrapData();

  if (params.entity === "customers") {
    return <CustomersManager initialRecords={data.customers} />;
  }

  if (params.entity === "products") {
    return <ProductsManager initialRecords={data.products} />;
  }

  if (params.entity === "users") {
    return <UsersManager initialRecords={data.users} />;
  }

  return (
    <Card>
      <CardContent className="p-8">
        <div className="text-2xl font-semibold">Master page tidak tersedia</div>
      </CardContent>
    </Card>
  );
}
