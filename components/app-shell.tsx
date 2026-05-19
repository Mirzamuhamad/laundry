"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import * as React from "react";
import { ChevronRight, ChevronsLeft, ChevronsRight, LogOut, Menu, Sparkles } from "lucide-react";
import { navigationItems, type UserRole } from "@/lib/data";
import { cn } from "@/lib/utils";
import { Button, Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui-kit";

const ROLE_STORAGE_KEY = "blueclean-role";
const SIDEBAR_STORAGE_KEY = "blueclean-sidebar-collapsed";

const RoleContext = React.createContext<{
  role: UserRole;
  setRole: (role: UserRole) => void;
} | null>(null);

export function RoleProvider({ children }: { children: React.ReactNode }) {
  const [role, setRole] = React.useState<UserRole>("Admin");

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      const storedRole = window.localStorage.getItem(ROLE_STORAGE_KEY) as UserRole | null;

      if (storedRole) {
        setRole(storedRole);
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  React.useEffect(() => {
    window.localStorage.setItem(ROLE_STORAGE_KEY, role);
  }, [role]);

  return <RoleContext.Provider value={{ role, setRole }}>{children}</RoleContext.Provider>;
}

export function useRole() {
  const context = React.useContext(RoleContext);
  if (!context) {
    throw new Error("useRole must be used within a RoleProvider");
  }

  return context;
}

function SidebarContent({
  collapsed = false,
  onNavigate,
  onToggle,
}: {
  collapsed?: boolean;
  onNavigate?: () => void;
  onToggle?: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { role, setRole } = useRole();
  const groupedItems = ["Overview", "Operasional", "Data"].map((group) => ({
    group,
    items: navigationItems.filter((item) => item.group === group && item.roles.includes(role)),
  }));

  return (
    <div className="flex h-full flex-col gap-6">
      <div
        className={cn(
          "rounded-[28px] bg-[linear-gradient(180deg,#1f67d2,#0e4ea8)] p-5 text-white shadow-[0_24px_70px_rgba(15,69,147,0.35)]",
          collapsed && "p-4",
        )}
      >
        <div className={cn("mb-6 flex items-center", collapsed ? "justify-center" : "justify-between")}>
          <div
            className={cn(
              "inline-flex items-center gap-2 rounded-full bg-white/16 px-3 py-1 text-xs font-medium uppercase tracking-[0.18em]",
              collapsed && "bg-transparent px-0 py-0",
            )}
          >
            <Sparkles className="size-3.5" />
            {!collapsed ? "BlueClean" : null}
          </div>
          {onToggle ? (
            <button
              type="button"
              onClick={onToggle}
              className="hidden rounded-2xl bg-white/12 p-2 text-white transition hover:bg-white/20 lg:inline-flex"
              aria-label={collapsed ? "Perlebar sidebar" : "Perkecil sidebar"}
            >
              {collapsed ? <ChevronsRight className="size-4" /> : <ChevronsLeft className="size-4" />}
            </button>
          ) : null}
        </div>
        {!collapsed ? <div className="text-2xl font-semibold leading-tight">Laundry Admin</div> : null}
      </div>

      {groupedItems.map(({ group, items }) =>
        items.length ? (
          <div key={group} className="space-y-2">
            {!collapsed ? (
              <div className="px-3 text-xs font-semibold uppercase tracking-[0.2em] text-[var(--muted-foreground)]">
                {group}
              </div>
            ) : null}
            <div className="space-y-1">
              {items.map((item) => {
                const isActive =
                  pathname === item.href ||
                  (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`));
                const Icon = item.icon;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavigate}
                    title={collapsed ? item.label : undefined}
                    className={cn(
                      "group flex rounded-2xl px-3 py-3 text-sm font-medium transition",
                      collapsed ? "items-center justify-center" : "items-center justify-between",
                      isActive
                        ? "bg-[var(--primary-soft)] text-[var(--primary-strong)]"
                        : "text-[var(--muted-foreground)] hover:bg-white hover:text-[var(--foreground)]",
                    )}
                  >
                    <span className={cn("flex items-center", collapsed ? "justify-center" : "gap-3")}>
                      <span
                        className={cn(
                          "flex size-9 items-center justify-center rounded-2xl",
                          isActive
                            ? "bg-white text-[var(--primary)]"
                            : "bg-[var(--muted)] text-[var(--muted-foreground)] group-hover:bg-[var(--primary-soft)] group-hover:text-[var(--primary)]",
                        )}
                      >
                        <Icon className="size-4" />
                      </span>
                      {!collapsed ? item.label : null}
                    </span>
                    {!collapsed ? <ChevronRight className="size-4 opacity-50" /> : null}
                  </Link>
                );
              })}
            </div>
          </div>
        ) : null,
      )}

      <div className="mt-auto pt-4">
        {collapsed ? (
          <button
            type="button"
            onClick={() => router.push("/login")}
            className="flex size-10 items-center justify-center rounded-2xl border border-[var(--border)] bg-white/80 text-[var(--muted-foreground)] transition hover:text-[var(--foreground)]"
            aria-label="Logout"
          >
            <LogOut className="size-4" />
          </button>
        ) : (
          <div className="space-y-3 rounded-[24px] border border-[var(--border)] bg-white/80 p-3">
            <select
              value={role}
              onChange={(event) => setRole(event.target.value as UserRole)}
              className="h-11 w-full rounded-2xl border border-[var(--border)] bg-white/90 px-4 text-sm font-medium text-[var(--foreground)] outline-none"
            >
              {(["Admin", "Kasir", "Owner", "Karyawan"] as UserRole[]).map((option) => (
                <option key={option} value={option}>
                  Role: {option}
                </option>
              ))}
            </select>
            <Button variant="outline" className="w-full" onClick={() => router.push("/login")}>
              <LogOut className="size-4" />
              Logout
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileNavOpen, setMobileNavOpen] = React.useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false);

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setSidebarCollapsed(window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "true");
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  React.useEffect(() => {
    window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(sidebarCollapsed));
  }, [sidebarCollapsed]);

  if (pathname === "/" || pathname === "/login") {
    return <>{children}</>;
  }

  return (
    <div
      className="min-h-screen lg:grid"
      style={{
        gridTemplateColumns: sidebarCollapsed ? "96px minmax(0,1fr)" : "300px minmax(0,1fr)",
      }}
    >
      <aside
        className={cn(
          "hidden border-r border-white/60 bg-white/56 p-4 backdrop-blur-xl transition-all lg:block",
          sidebarCollapsed ? "lg:p-3" : "lg:p-5",
        )}
      >
        <SidebarContent
          collapsed={sidebarCollapsed}
          onToggle={() => setSidebarCollapsed((current) => !current)}
        />
      </aside>

      <div className="flex min-h-screen flex-col">
        <Dialog open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
          <DialogTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className="fixed left-4 top-4 z-30 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="size-4" />
            </Button>
          </DialogTrigger>
          <DialogContent className="w-[min(360px,calc(100vw-1rem))] p-4">
            <DialogTitle className="sr-only">Navigasi</DialogTitle>
            <SidebarContent onNavigate={() => setMobileNavOpen(false)} />
          </DialogContent>
        </Dialog>

        <main className="flex-1 px-4 pb-5 pt-16 sm:px-6 sm:pt-18 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
