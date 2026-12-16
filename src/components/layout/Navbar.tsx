"use client";

import React, { useState } from "react";
import { Menu, X, ArrowUpRight, Sparkles } from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import ThemeToggle from "@/components/layout/ThemeToggle";
import UnifiedSearchBar from "@/components/layout/UnifiedSearchBar";

const navLinks = [
  { label: "Features", href: "#features" },
  { label: "Integrations", href: "/integrations" },
  { label: "Playground", href: "#demo" },
  { label: "GitHub", href: "https://github.com/pangrusak/Capri", external: true },
];

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const { user, loading } = useAuth();

  return (
    <header className="sticky top-0 z-50 w-full bg-canvas/80 backdrop-blur-xl border-b border-line">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-[72px] items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 group">
            <img
              src="/logo.png"
              alt="Capri Logo"
              className="h-9 w-9 rounded-xl object-cover border border-line group-hover:rotate-6 transition-transform"
            />
            <span className="text-lg font-bold tracking-tight">Capri</span>
            <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-line px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-ink-muted">
              <Sparkles className="h-2.5 w-2.5 text-primary" />
              Beta
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-1 rounded-full border border-line bg-canvas-2/60 p-1">
            {navLinks.map((link) =>
              link.external ? (
                <a
                  key={link.label}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full px-4 py-2 text-[13px] font-semibold text-ink-muted hover:bg-surface hover:text-ink transition-colors"
                >
                  {link.label}
                </a>
              ) : (
                <Link
                  key={link.label}
                  href={link.href}
                  className="rounded-full px-4 py-2 text-[13px] font-semibold text-ink-muted hover:bg-surface hover:text-ink transition-colors"
                >
                  {link.label}
                </Link>
              )
            )}
          </nav>

          <div className="hidden md:flex items-center gap-2">
            <div className="hidden xl:block">
              <UnifiedSearchBar />
            </div>
            <ThemeToggle />
            {loading ? (
              <div className="h-11 w-24 rounded-full border border-line" />
            ) : user ? (
              <Link href="/dashboard" className="btn-primary btn-sm">
                Dashboard
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            ) : (
              <Link href="/sign-up" className="btn-primary btn-sm">
                Get Started
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            )}
          </div>

          <div className="flex items-center gap-2 md:hidden">
            <ThemeToggle />
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="rounded-lg border border-line p-2.5 text-ink hover:bg-canvas-2 transition-colors"
              aria-label="Toggle menu"
            >
              {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {isOpen && (
        <div className="border-t border-line bg-canvas px-5 py-5 md:hidden">
          <nav className="flex flex-col gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                onClick={() => setIsOpen(false)}
                className="rounded-xl px-3 py-3 text-sm font-semibold text-ink hover:bg-canvas-2"
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="my-4">
            <UnifiedSearchBar />
          </div>
          <div className="flex flex-col gap-2 pt-2">
            {user ? (
              <Link
                href="/dashboard"
                onClick={() => setIsOpen(false)}
                className="btn-primary btn-sm w-full"
              >
                Open Dashboard
              </Link>
            ) : (
              <>
                <Link
                  href="/sign-in"
                  onClick={() => setIsOpen(false)}
                  className="btn-secondary btn-sm w-full"
                >
                  Sign In
                </Link>
                <Link
                  href="/sign-up"
                  onClick={() => setIsOpen(false)}
                  className="btn-primary btn-sm w-full"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
