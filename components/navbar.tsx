"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { Brain, History } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const ThemeToggle = dynamic(() => import("@/components/theme-toggle").then((module) => module.ThemeToggle), {
  ssr: false,
});

const navLinks = [
  { href: "/", label: "Home" },
  { href: "/setup", label: "Setup" },
  { href: "/interview", label: "Interview" },
  { href: "/results", label: "Results" },
];

export function Navbar() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-50 border-b border-(--border) bg-[color-mix(in_oklab,var(--surface)_92%,transparent)] backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="inline-flex items-center gap-2">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-(--brand) text-white">
            <Brain className="h-4 w-4" />
          </span>
          <span className="text-sm font-semibold sm:text-base">Interview Cracker Bot</span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "rounded-lg px-3 py-2 text-sm transition-colors",
                pathname === link.href ? "bg-(--surface-2) text-foreground" : "text-(--muted) hover:text-foreground",
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link href="/results">
            <Button variant="secondary" size="sm" className="hidden sm:inline-flex">
              <History className="h-4 w-4" />
              History
            </Button>
          </Link>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}