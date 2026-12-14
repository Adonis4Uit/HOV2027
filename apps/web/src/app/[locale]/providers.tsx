"use client";
import { ThemeProvider } from "next-themes";
import { SmoothScroll } from "@/components/layout/SmoothScroll";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="data-theme" defaultTheme="system" enableSystem>
      <SmoothScroll />
      {children}
    </ThemeProvider>
  );
}
