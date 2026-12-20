"use client";
import { AdminRefresh } from "@/components/admin/AdminRefresh";
import { ThemeProvider } from "next-themes";
import { AuthProvider } from "@/components/auth/AuthProvider";

export function Providers({ children, defaultTheme = "light" }: { children: React.ReactNode; defaultTheme?: "light" | "dark" }) {
  return (
    <ThemeProvider attribute="data-theme" defaultTheme={defaultTheme} enableSystem={false}>
      <AuthProvider>{children}</AuthProvider>
      <AdminRefresh />
    </ThemeProvider>
  );
}
