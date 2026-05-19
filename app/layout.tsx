import type { Metadata } from "next";
import "./globals.css";
import { AppShell, RoleProvider } from "@/components/app-shell";

export const metadata: Metadata = {
  title: "BlueClean Laundry Admin",
  description: "Frontend dashboard for BlueClean laundry management system.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="min-h-full bg-[var(--background)] text-[var(--foreground)]">
        <RoleProvider>
          <AppShell>{children}</AppShell>
        </RoleProvider>
      </body>
    </html>
  );
}
